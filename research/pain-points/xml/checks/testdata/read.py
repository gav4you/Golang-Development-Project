# Reads an XML file into a tree and prints how many milliseconds that took.
import sys
import time
import xml.etree.ElementTree as tree

text = open(sys.argv[1], "rb").read()
start = time.perf_counter()
books = tree.fromstring(text)
print((time.perf_counter() - start) * 1000)
assert len(books) == 100_000
