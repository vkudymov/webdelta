# filediff-llm

Aligns paragraphs of two document versions by content, then asks a model whether the remaining fragments still mean the same thing.

A paragraph inserted at the top does not mark every following paragraph as changed. Rewording with the same obligation is not a content change. A different number, date, or duty is.

Supported backends: OpenAI-compatible servers (LM Studio, OpenAI, DeepSeek), GigaChat, YandexGPT.

```python
from filediff_llm import JsonlUsageStore, OpenAICompatibleProvider, align_and_compare

provider = OpenAICompatibleProvider(
    base_url="http://127.0.0.1:1234/v1",
    api_key="lm-studio",
    model="local-model",
)
diff = await align_and_compare(
    left_text,
    right_text,
    filename="contract.docx",
    provider=provider,
    usage=JsonlUsageStore("filediff-usage.jsonl"),
)
```

`create_provider("gigachat"|"yandexgpt"|"openai", ...)` builds the matching backend. `list_models(base_url, api_key)` still reads OpenAI-compatible `GET /v1/models`. Token use is appended as JSONL.
