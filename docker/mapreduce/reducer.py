import sys


current_word = None
current_count = 0

for line in sys.stdin:
    word, separator, count_text = line.rstrip("\n").rpartition("\t")
    if not separator:
        raise ValueError(f"Malformed mapper output: {line.rstrip()!r}")

    count = int(count_text)
    if current_word is not None and word != current_word:
        print(f"{current_word}\t{current_count}")
        current_count = 0

    current_word = word
    current_count += count

if current_word is not None:
    print(f"{current_word}\t{current_count}")
