import pytest
from app.services.analytics_service import analytics_service

# Exact sample output verified from user's Hadoop Streaming WordCount run
SAMPLE_VERIFIED_OUTPUT = """
and          1
hadoop       3
hello        2
is           1
mapreduce    1
powerful     1
python       2
together     1
work         1
"""


def test_parse_wordcount_exact_sample():
    """
    Verifies that the reducer parser correctly extracts words and frequencies
    from the verified sample dataset without assuming tabs.
    """
    results = analytics_service.parse_wordcount_output(SAMPLE_VERIFIED_OUTPUT)

    assert len(results) == 9

    # Most frequent is hadoop with 3
    assert results[0]["word"] == "hadoop"
    assert results[0]["frequency"] == 3
    assert results[0]["rank"] == 1

    # Total tokens = 1 + 3 + 2 + 1 + 1 + 1 + 2 + 1 + 1 = 13
    total_tokens = sum(r["frequency"] for r in results)
    assert total_tokens == 13

    # Check words with 2 counts
    two_counts = {r["word"] for r in results if r["frequency"] == 2}
    assert two_counts == {"hello", "python"}


def test_summary_statistics():
    """
    Verifies summary statistical computations.
    """
    results = analytics_service.parse_wordcount_output(SAMPLE_VERIFIED_OUTPUT)
    summary = analytics_service.compute_summary_statistics(results)

    assert summary["total_words"] == 13
    assert summary["unique_words"] == 9
    assert summary["most_frequent_word"] == "hadoop"
    assert summary["most_frequent_count"] == 3
    assert summary["vocabulary_diversity_percentage"] == round((9 / 13) * 100, 2)
    assert len(summary["top_10"]) == 9


def test_csv_generation():
    """
    Verifies CSV generation format matches requirements:
    Rank,Word,Frequency,Percentage
    """
    results = analytics_service.parse_wordcount_output(SAMPLE_VERIFIED_OUTPUT)
    csv_str = analytics_service.generate_csv(results)

    lines = csv_str.strip().splitlines()
    assert lines[0] == "Rank,Word,Frequency,Percentage"
    assert "1,hadoop,3" in lines[1]
