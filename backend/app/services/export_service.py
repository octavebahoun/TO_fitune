import json
import csv
import io
from typing import List
from app.models import DatasetEntry


def entries_to_dicts(entries: List[DatasetEntry]) -> List[dict]:
    return [
        {
            "id": e.id,
            "domain": e.domain,
            "instruction": e.instruction,
            "input_context": e.input_context or "",
            "output": e.output,
            "model_source": e.model_source,
            "scores": e.scores,
            "tags": e.tags,
            "version": e.version,
            "created_at": str(e.created_at),
        }
        for e in entries
    ]


def export_json(entries: List[DatasetEntry]) -> bytes:
    data = entries_to_dicts(entries)
    return json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")


def export_csv(entries: List[DatasetEntry]) -> bytes:
    data = entries_to_dicts(entries)
    if not data:
        return b""
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=["id", "domain", "instruction", "input_context", "output", "model_source", "tags", "version", "created_at"])
    writer.writeheader()
    for row in data:
        row["tags"] = ",".join(row.get("tags") or [])
        row.pop("scores", None)
        writer.writerow(row)
    return output.getvalue().encode("utf-8")


def export_txt(entries: List[DatasetEntry]) -> bytes:
    lines = []
    for e in entries:
        lines.append(f"=== [{e.domain.upper()}] ===")
        lines.append(f"INSTRUCTION: {e.instruction}")
        lines.append(f"MODEL: {e.model_source}")
        lines.append(f"OUTPUT:\n{e.output}")
        lines.append(f"TAGS: {', '.join(e.tags or [])}")
        lines.append("")
    return "\n".join(lines).encode("utf-8")


def export_excel(entries: List[DatasetEntry]) -> bytes:
    try:
        import pandas as pd
        data = entries_to_dicts(entries)
        for row in data:
            row["tags"] = ",".join(row.get("tags") or [])
            if isinstance(row.get("scores"), dict):
                row["score_visual"] = row["scores"].get("visual")
                row["score_code"] = row["scores"].get("code")
                row["score_security"] = row["scores"].get("security")
                row["score_logic"] = row["scores"].get("logic")
                row["score_average"] = row["scores"].get("average")
            row.pop("scores", None)
        df = pd.DataFrame(data)
        buf = io.BytesIO()
        df.to_excel(buf, index=False, engine="openpyxl")
        return buf.getvalue()
    except ImportError:
        return export_csv(entries)
