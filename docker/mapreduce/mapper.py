import re
import sys


for line in sys.stdin:
    for word in re.findall(r"\b\w+\b", line.lower()):
        print(f"{word}\t1")
