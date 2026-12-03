from services.chunking import chunk_pages
 
 
def make_page(page_number, word_count):
    words = " ".join(f"word{i}" for i in range(word_count))
    return {"page": page_number, "text": words}
 
 
def test_short_page_becomes_one_chunk():
    chunks = chunk_pages([make_page(1, 50)])
    assert len(chunks) == 1
    assert chunks[0]["page"] == 1
 
 
def test_long_page_is_split_with_overlap():
    chunks = chunk_pages([make_page(1, 300)], chunk_size=150, overlap=30)
    assert len(chunks) >= 2
    first_words = chunks[0]["text"].split()
    second_words = chunks[1]["text"].split()
    assert len(first_words) == 150
    # the last 30 words of chunk 1 are the first 30 words of chunk 2
    assert first_words[-30:] == second_words[:30]
 
 
def test_chunks_keep_their_page_numbers():
    chunks = chunk_pages([make_page(1, 20), make_page(2, 20)])
    assert [c["page"] for c in chunks] == [1, 2]
 
 
def test_empty_pages_are_skipped():
    chunks = chunk_pages([{"page": 1, "text": "   "}, make_page(2, 10)])
    assert [c["page"] for c in chunks] == [2]
 