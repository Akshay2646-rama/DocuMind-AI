def chunk_pages(pages, chunk_size=150, overlap=30):
    """Split each page's text into overlapping chunks of words.

    Every chunk remembers which page it came from, so we can
    show page references in the chatbot later.
    """
    chunks = []
    step = chunk_size - overlap  # how far to move forward each time

    for page in pages:
        words = page["text"].split()

        for start in range(0, len(words), step):
            chunk_words = words[start:start + chunk_size]
            chunks.append({
                "chunk_index": len(chunks),
                "page": page["page"],
                "text": " ".join(chunk_words),
            })
            # Stop when this chunk already reached the end of the page
            if start + chunk_size >= len(words):
                break

    return chunks