"""AI service for content generation."""

import time
from typing import Any

from anthropic import Anthropic
from openai import OpenAI

from app.config import settings
from app.core.exceptions import ProcessingException
from app.models.lesson import MaterialType


class AIService:
    """AI service for generating lesson materials.

    Uses Claude Sonnet 4.5 as main model for generating materials.
    Uses GPT-4 mini for compression/summarization tasks.
    """

    def __init__(self) -> None:
        self.openai_client: OpenAI | None = None
        self.anthropic_client: Anthropic | None = None

        if settings.openai_api_key:
            self.openai_client = OpenAI(api_key=settings.openai_api_key)

        if settings.anthropic_api_key:
            self.anthropic_client = Anthropic(api_key=settings.anthropic_api_key)

    async def transcribe_audio(self, audio_file_path: str) -> str:
        """Transcribe audio file to text using Vosk."""
        from app.services.transcription import get_transcription_service

        service = get_transcription_service()
        return await service.transcribe_async(audio_file_path)

    async def generate_material(
        self,
        material_type: MaterialType,
        lesson_content: str,
        student_name: str,
        subject: str,
        topic: str | None = None,
        additional_context: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Generate lesson material using AI.

        Main materials (notes, homework, parent reports) use Claude Sonnet 4.5.
        Summaries use GPT-4 mini for compression.
        """
        start_time = time.time()

        prompt = self._build_prompt(
            material_type=material_type,
            lesson_content=lesson_content,
            student_name=student_name,
            subject=subject,
            topic=topic,
            additional_context=additional_context,
        )

        # Use compression model for summaries, main model for everything else
        use_compression = material_type == MaterialType.SUMMARY
        content, model_used = await self._generate_with_ai(prompt, use_compression=use_compression)
        generation_time_ms = int((time.time() - start_time) * 1000)

        return {
            "content": content,
            "word_count": len(content.split()),
            "generation_time_ms": generation_time_ms,
            "ai_model": model_used,
        }

    def _build_prompt(
        self,
        material_type: MaterialType,
        lesson_content: str,
        student_name: str,
        subject: str,
        topic: str | None,
        additional_context: dict[str, Any] | None,
    ) -> str:
        """Build prompt for AI generation."""
        topic_str = f" по теме '{topic}'" if topic else ""

        if material_type == MaterialType.LESSON_NOTES:
            return f"""Ты — опытный репетитор. Создай структурированный конспект урока на основе следующей информации.

Ученик: {student_name}
Предмет: {subject}{topic_str}

Содержание урока:
{lesson_content}

Создай подробный конспект урока в формате Markdown, включающий:
1. **Тема урока** — краткое описание
2. **Цели урока** — что ученик должен освоить
3. **Ключевые понятия** — основные термины и определения
4. **Основной материал** — подробное изложение с примерами
5. **Важные формулы/правила** (если применимо)
6. **Примеры решения задач** (если применимо)
7. **Краткие выводы**

Пиши понятным языком, подходящим для ученика."""

        elif material_type == MaterialType.HOMEWORK:
            return f"""Ты — опытный репетитор. Создай домашнее задание на основе проведённого урока.

Ученик: {student_name}
Предмет: {subject}{topic_str}

Содержание урока:
{lesson_content}

Создай домашнее задание в формате Markdown:
1. **Тема** — краткое напоминание о теме урока
2. **Задания** — 5-7 заданий разного уровня сложности:
   - 2-3 базовых задания для закрепления
   - 2-3 задания среднего уровня
   - 1-2 задания повышенной сложности (со звёздочкой)
3. **Дополнительные материалы** — что можно почитать/посмотреть (опционально)

Задания должны быть конкретными и проверяемыми."""

        elif material_type == MaterialType.PARENT_REPORT:
            return f"""Ты — репетитор, который пишет отчёт для родителей о проведённом уроке.

Ученик: {student_name}
Предмет: {subject}{topic_str}

Содержание урока:
{lesson_content}

Напиши краткий, но информативный отчёт для родителей:
1. **Тема урока** — что изучали
2. **Что освоили** — какие навыки и знания получил ученик
3. **Успехи** — что получилось хорошо
4. **Над чем работаем** — области для улучшения (в позитивном ключе)
5. **Домашнее задание** — что задано на дом
6. **Рекомендации** — как родители могут помочь (опционально)

Тон: профессиональный, но тёплый и поддерживающий."""

        elif material_type == MaterialType.SUMMARY:
            return f"""Создай краткое резюме урока.

Ученик: {student_name}
Предмет: {subject}{topic_str}

Содержание урока:
{lesson_content}

Напиши краткое резюме (3-5 предложений), отражающее основные моменты урока."""

        else:
            raise ProcessingException(f"Unknown material type: {material_type}")

    async def _generate_with_ai(self, prompt: str, use_compression: bool = False) -> tuple[str, str]:
        """Generate content using configured AI provider.

        Args:
            prompt: The prompt to send to the AI
            use_compression: If True, use GPT-4 mini for compression tasks

        Returns:
            Tuple of (generated content, model name used)
        """
        try:
            if use_compression:
                # Use GPT-4 mini for compression/summary tasks
                return await self._generate_with_openai(
                    prompt,
                    model=settings.ai_compression_model
                )
            else:
                # Use Claude Sonnet 4.5 as main model
                if self.anthropic_client:
                    return await self._generate_with_claude(
                        prompt,
                        model=settings.ai_main_model
                    )
                elif self.openai_client:
                    # Fallback to OpenAI if Anthropic not configured
                    return await self._generate_with_openai(
                        prompt,
                        model="gpt-4o"
                    )
                else:
                    raise ProcessingException("No AI provider configured")

        except Exception as e:
            raise ProcessingException(f"AI generation failed: {e}")

    async def _generate_with_claude(self, prompt: str, model: str) -> tuple[str, str]:
        """Generate content using Claude."""
        if not self.anthropic_client:
            raise ProcessingException("Anthropic client not configured")

        response = self.anthropic_client.messages.create(
            model=model,
            max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
        )
        return response.content[0].text, model

    async def _generate_with_openai(self, prompt: str, model: str) -> tuple[str, str]:
        """Generate content using OpenAI."""
        if not self.openai_client:
            raise ProcessingException("OpenAI client not configured")

        response = self.openai_client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": "Ты — профессиональный репетитор с большим опытом преподавания. Отвечай на русском языке.",
                },
                {"role": "user", "content": prompt},
            ],
            max_tokens=4096,
            temperature=0.7,
        )
        return response.choices[0].message.content or "", model

    async def compress_notes(self, notes: str, target_length: int = 500) -> dict[str, Any]:
        """Compress lesson notes using GPT-4 mini.

        This is specifically for compressing existing notes to a shorter format.
        """
        start_time = time.time()

        prompt = f"""Сожми следующий конспект урока до примерно {target_length} слов,
сохраняя ключевые понятия и основную информацию.

Исходный конспект:
{notes}

Создай сжатую версию, сохраняя:
- Ключевые термины и определения
- Основные формулы (если есть)
- Главные выводы

Убери:
- Избыточные примеры
- Повторения
- Вводные фразы"""

        content, model_used = await self._generate_with_openai(
            prompt,
            model=settings.ai_compression_model
        )
        generation_time_ms = int((time.time() - start_time) * 1000)

        return {
            "content": content,
            "word_count": len(content.split()),
            "generation_time_ms": generation_time_ms,
            "ai_model": model_used,
        }

    async def improve_text(self, text: str, instructions: str) -> str:
        """Improve or edit existing text based on instructions."""
        prompt = f"""Отредактируй следующий текст согласно инструкциям.

Текст:
{text}

Инструкции:
{instructions}

Верни только отредактированный текст без пояснений."""

        content, _ = await self._generate_with_claude(
            prompt,
            model=settings.ai_main_model
        )
        return content
