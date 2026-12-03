import pytest
 
from services.quiz import parse_questions
 
GOOD_QUESTION = (
    '{"question": "What is habit stacking?", '
    '"options": ["A", "B", "C", "D"], "correct_index": 1, '
    '"explanation": "Because...", "page": 64}'
)
 
 
def test_parses_clean_json():
    questions = parse_questions('{"questions": [' + GOOD_QUESTION + "]}")
    assert len(questions) == 1
    assert questions[0]["correct_index"] == 1
    assert questions[0]["page"] == 64
 
 
def test_ignores_extra_text_around_json():
    raw = "Sure! Here is your quiz:\n```json\n{\"questions\": [" + GOOD_QUESTION + "]}\n```"
    assert len(parse_questions(raw)) == 1
 
 
def test_drops_invalid_questions():
    bad = '{"question": "Bad", "options": ["only", "three", "options"], "correct_index": 0}'
    questions = parse_questions('{"questions": [' + GOOD_QUESTION + ", " + bad + "]}")
    assert len(questions) == 1
 
 
def test_raises_when_no_json():
    with pytest.raises(ValueError):
        parse_questions("I cannot create a quiz.")
 