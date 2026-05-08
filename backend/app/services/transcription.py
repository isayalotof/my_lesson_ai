"""Transcription service using Vosk."""

import json
import os
import wave
from pathlib import Path

from pydub import AudioSegment
from vosk import KaldiRecognizer, Model, SetLogLevel

from app.config import settings
from app.core.exceptions import ProcessingException

# Suppress Vosk logs
SetLogLevel(-1)


class TranscriptionService:
    """Speech-to-text transcription using Vosk."""

    def __init__(self, model_path: str | None = None) -> None:
        """
        Initialize transcription service.

        Args:
            model_path: Path to Vosk model directory.
                       Defaults to settings.vosk_model_path
        """
        self.model_path = model_path or settings.vosk_model_path
        self._model: Model | None = None

    @property
    def model(self) -> Model:
        """Lazy load Vosk model."""
        if self._model is None:
            if not Path(self.model_path).exists():
                raise ProcessingException(
                    f"Vosk model not found at {self.model_path}. "
                    "Download from https://alphacephei.com/vosk/models"
                )
            self._model = Model(self.model_path)
        return self._model

    def _convert_to_wav(self, audio_path: str) -> str:
        """Convert audio file to WAV format required by Vosk."""
        audio = AudioSegment.from_file(audio_path)

        # Convert to mono, 16kHz, 16-bit
        audio = audio.set_channels(1)
        audio = audio.set_frame_rate(16000)
        audio = audio.set_sample_width(2)

        # Save as WAV
        wav_path = audio_path.rsplit(".", 1)[0] + "_converted.wav"
        audio.export(wav_path, format="wav")

        return wav_path

    def transcribe(self, audio_path: str) -> str:
        """
        Transcribe audio file to text.

        Args:
            audio_path: Path to audio file (mp3, wav, m4a, etc.)

        Returns:
            Transcribed text
        """
        try:
            # Convert to WAV if needed
            if not audio_path.endswith(".wav"):
                wav_path = self._convert_to_wav(audio_path)
                cleanup_wav = True
            else:
                wav_path = audio_path
                cleanup_wav = False

            # Open WAV file
            wf = wave.open(wav_path, "rb")

            # Verify format
            if wf.getnchannels() != 1 or wf.getsampwidth() != 2:
                raise ProcessingException(
                    "Audio must be mono 16-bit. Conversion failed."
                )

            # Create recognizer
            rec = KaldiRecognizer(self.model, wf.getframerate())
            rec.SetWords(True)

            # Process audio
            results = []
            while True:
                data = wf.readframes(4000)
                if len(data) == 0:
                    break
                if rec.AcceptWaveform(data):
                    result = json.loads(rec.Result())
                    if result.get("text"):
                        results.append(result["text"])

            # Get final result
            final_result = json.loads(rec.FinalResult())
            if final_result.get("text"):
                results.append(final_result["text"])

            wf.close()

            # Cleanup converted file
            if cleanup_wav and os.path.exists(wav_path):
                os.remove(wav_path)

            return " ".join(results)

        except Exception as e:
            raise ProcessingException(f"Transcription failed: {e}")

    async def transcribe_async(self, audio_path: str) -> str:
        """
        Async wrapper for transcription.

        Note: Vosk itself is synchronous, so we just call the sync method.
        For true async, consider running in a thread pool.
        """
        import asyncio

        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self.transcribe, audio_path)


# Singleton instance
_transcription_service: TranscriptionService | None = None


def get_transcription_service() -> TranscriptionService:
    """Get transcription service singleton."""
    global _transcription_service
    if _transcription_service is None:
        _transcription_service = TranscriptionService()
    return _transcription_service
