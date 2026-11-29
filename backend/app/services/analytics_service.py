import io
import csv
import re
from typing import List, Dict, Optional, Tuple
from app.core.logging_config import logger


class AnalyticsService:
    """
    Parses Hadoop MapReduce WordCount output and calculates statistical analytics.
    """

    def parse_wordcount_output(self, raw_output: str) -> List[Dict]:
        """
        Robustly parses reducer output.
        The reducer produces aligned output, e.g.:
        and          1
        hadoop       3
        hello        2

        Supports spaces or tabs as separators and handles malformed lines gracefully.
        Returns a list of dicts: [{"rank": 1, "word": "hadoop", "frequency": 3, "percentage": 18.75}, ...]
        """
        if not raw_output or not raw_output.strip():
            logger.warning("Empty MapReduce output provided to parser")
            return []

        counts = {}
        # Parse line by line
        for line_num, line in enumerate(raw_output.strip().splitlines(), 1):
            line = line.strip()
            if not line:
                continue

            # Skip Hadoop info messages if any leaked into output
            if line.startswith("SLF4J:") or line.startswith("log4j:"):
                continue

            # Match word and integer count (splitting from the right)
            # Regex captures the word (which may contain internal punctuation) and the count at the end
            match = re.match(r"^(.*?)\s+(\d+)$", line)
            if match:
                word = match.group(1).strip()
                try:
                    freq = int(match.group(2))
                    counts[word] = counts.get(word, 0) + freq
                except ValueError:
                    logger.debug(f"Skipping line {line_num} with invalid count: {line}")
            else:
                # Fallback: simple whitespace split
                parts = line.split()
                if len(parts) >= 2 and parts[-1].isdigit():
                    word = " ".join(parts[:-1]).strip()
                    freq = int(parts[-1])
                    counts[word] = counts.get(word, 0) + freq
                else:
                    logger.debug(f"Malformed MapReduce output line {line_num}: {line}")

        if not counts:
            return []

        # Sort descending by frequency, then alphabetically by word
        sorted_words = sorted(counts.items(), key=lambda x: (-x[1], x[0]))
        total_words = sum(counts.values())

        results = []
        for rank, (word, freq) in enumerate(sorted_words, 1):
            pct = round((freq / total_words) * 100, 2) if total_words > 0 else 0.0
            results.append({
                "rank": rank,
                "word": word,
                "frequency": freq,
                "percentage": pct
            })

        return results

    def compute_summary_statistics(self, word_list: List[Dict]) -> Dict:
        """
        Calculates high-level statistical summaries from parsed word items:
        - Total words
        - Unique words
        - Most frequent word & count
        - Least frequent word & count
        - Average word length
        - Vocabulary diversity percentage
        """
        if not word_list:
            return {
                "total_words": 0,
                "unique_words": 0,
                "most_frequent_word": None,
                "most_frequent_count": 0,
                "least_frequent_word": None,
                "least_frequent_count": 0,
                "average_word_length": 0.0,
                "vocabulary_diversity_percentage": 0.0,
                "top_10": [],
                "top_25": [],
                "top_50": []
            }

        total_words = sum(item["frequency"] for item in word_list)
        unique_words = len(word_list)

        most_frequent = word_list[0]
        least_frequent = word_list[-1]

        # Average word length weighted by token frequency
        total_chars = sum(len(item["word"]) * item["frequency"] for item in word_list)
        avg_len = round(total_chars / total_words, 2) if total_words > 0 else 0.0

        # Lexical diversity: (unique words / total words) * 100
        vocab_diversity = round((unique_words / total_words) * 100, 2) if total_words > 0 else 0.0

        return {
            "total_words": total_words,
            "unique_words": unique_words,
            "most_frequent_word": most_frequent["word"],
            "most_frequent_count": most_frequent["frequency"],
            "least_frequent_word": least_frequent["word"],
            "least_frequent_count": least_frequent["frequency"],
            "average_word_length": avg_len,
            "vocabulary_diversity_percentage": vocab_diversity,
            "top_10": word_list[:10],
            "top_25": word_list[:25],
            "top_50": word_list[:50]
        }

    def generate_csv(self, word_list: List[Dict]) -> str:
        """
        Generates an RFC 4180 compliant CSV string from word items.
        Format: Rank,Word,Frequency,Percentage
        """
        output = io.StringIO()
        writer = csv.writer(output, quoting=csv.QUOTE_MINIMAL)
        writer.writerow(["Rank", "Word", "Frequency", "Percentage"])
        for item in word_list:
            writer.writerow([
                item.get("rank", ""),
                item.get("word", ""),
                item.get("frequency", 0),
                f"{item.get('percentage', 0.0)}%"
            ])
        return output.getvalue()


analytics_service = AnalyticsService()
