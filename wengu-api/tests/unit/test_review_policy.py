"""复习策略纯函数：固定阶梯、自适应因子、抗挫败三规则、毕业判定。"""

from __future__ import annotations

import math
from datetime import date

import pytest
from app.services.review import ReviewFact, ReviewStateError, replay_review_state
from app.services.review_policy import (
    MATH_LADDER,
    MEMORY_LADDER,
    ReviewState,
    canonical_subject,
    decide,
    initial_state,
    ladder_for,
    mastery_state,
    review_interval,
)

DAY = date(2026, 10, 25)


def test_initial_state_enters_first_rung_with_one_wrong() -> None:
    assert initial_state() == ReviewState(rung=0, times_wrong=1, trailing_correct=0)


def test_wrong_stays_on_rung_and_halves_after_repeat() -> None:
    decision = decide(initial_state(), correct=False, completed_on=DAY)

    assert decision.state == ReviewState(rung=0, times_wrong=2, trailing_correct=0)
    assert decision.base_days == MATH_LADDER[0]
    assert decision.interval_days == 1  # 1 天折半后仍保底 1 天
    assert decision.due_on == date(2026, 10, 26)
    assert decision.graduated is False


def test_correct_advances_rung_and_uses_next_base() -> None:
    decision = decide(initial_state(), correct=True, completed_on=DAY)

    assert decision.state == ReviewState(rung=1, times_wrong=0, trailing_correct=1)
    assert decision.base_days == MATH_LADDER[1]
    assert decision.interval_days == 10
    assert decision.due_on == date(2026, 11, 4)
    assert decision.graduated is False


def test_mastery_factor_and_repeat_wrong_halving() -> None:
    assert review_interval(10, mastery=0.0) == 10
    assert review_interval(10, mastery=0.5) == 30
    assert review_interval(10, mastery=1.0) == 50
    assert review_interval(10, mastery=1.0, times_wrong=2) == 25
    assert review_interval(10, mastery=2.0) == 50
    assert review_interval(10, mastery=-1.0) == 10
    assert review_interval(10, mastery=math.nan) == 10
    assert review_interval(1, mastery=0.5, times_wrong=3) == 2
    assert review_interval(1, mastery=0.0, times_wrong=3) == 1


def test_graduate_only_when_times_wrong_zero_and_tail_streak_reaches_three() -> None:
    state = ReviewState(rung=2, times_wrong=1, trailing_correct=2)
    decision = decide(state, correct=True, completed_on=DAY)

    assert decision.state == ReviewState(rung=2, times_wrong=0, trailing_correct=3)
    assert decision.graduated is True
    assert decision.interval_days is None
    assert decision.due_on is None


def test_correct_with_remaining_wrong_count_does_not_graduate() -> None:
    state = ReviewState(rung=2, times_wrong=2, trailing_correct=2)
    decision = decide(state, correct=True, completed_on=DAY)

    assert decision.state.times_wrong == 1
    assert decision.graduated is False
    assert decision.due_on is not None
    assert decision.interval_days == 30  # 折半只发生在更新后 times_wrong > 1


def test_repeat_wrong_on_high_rung_halves_interval() -> None:
    state = ReviewState(rung=2, times_wrong=1, trailing_correct=0)
    decision = decide(state, correct=False, completed_on=DAY)

    assert decision.state.times_wrong == 2
    assert decision.base_days == MATH_LADDER[2]
    assert decision.interval_days == 15


def test_wrong_never_regresses_rung_but_resets_streak() -> None:
    state = ReviewState(rung=2, times_wrong=0, trailing_correct=2)
    decision = decide(state, correct=False, completed_on=DAY)

    assert decision.state == ReviewState(rung=2, times_wrong=1, trailing_correct=0)
    assert decision.base_days == MATH_LADDER[2]
    assert decision.graduated is False


def test_graduated_wrong_revives_from_first_rung() -> None:
    """U3 复活：毕业态再错 → initial_state + 首档间隔（唯一窄例外）。"""

    graduated = ReviewState(rung=2, times_wrong=0, trailing_correct=3)
    decision = decide(graduated, correct=False, completed_on=DAY)

    assert decision.state == initial_state()
    assert decision.base_days == MATH_LADDER[0]
    assert decision.interval_days == 1
    assert decision.due_on == date(2026, 10, 26)
    assert decision.graduated is False


def test_graduated_correct_stays_graduated_for_data_integrity() -> None:
    """毕业态遇 correct=True 语义不变（重放侧仍按数据损坏抛错）。"""

    graduated = ReviewState(rung=2, times_wrong=0, trailing_correct=3)
    decision = decide(graduated, correct=True, completed_on=DAY)

    assert decision.state.times_wrong == 0
    assert decision.state.trailing_correct == 4
    assert decision.interval_days is None
    assert decision.graduated is True


def test_normal_wrong_still_never_regresses_rung() -> None:
    """D6 回归：非毕业态答错仍不倒退 rung（仅毕业边界例外）。"""

    decision = decide(
        ReviewState(rung=2, times_wrong=1, trailing_correct=0),
        correct=False,
        completed_on=DAY,
    )
    assert decision.state.rung == 2
    assert decision.state.times_wrong == 2


def _fact(correct: bool, day: int) -> ReviewFact:
    return ReviewFact(correct=correct, completed_on=date(2026, 11, day), mastery=0.0)


def test_replay_graduation_then_wrong_revives_deterministically() -> None:
    """D3：毕业→再错→复活 两次重放同结果；毕业→再对仍抛（数据完整性）。"""

    facts = [
        _fact(True, 1),
        _fact(True, 2),
        _fact(True, 3),
        _fact(False, 4),
    ]
    first = replay_review_state(facts, MATH_LADDER)
    second = replay_review_state(facts, MATH_LADDER)
    assert first == initial_state()
    assert second == first

    with pytest.raises(ReviewStateError, match="毕业后仍有复习事件"):
        replay_review_state(
            [_fact(True, 1), _fact(True, 2), _fact(True, 3), _fact(True, 4)],
            MATH_LADDER,
        )


def test_memory_and_math_ladders_are_subject_specific() -> None:
    # P8-30：记忆集合由 manifest 派生集合传入，不再硬编码 frozenset。
    known = {"英语", "历史", "科学", "道德与法治"}
    assert ladder_for("数学", known) == MATH_LADDER
    assert ladder_for("物理", known) == MATH_LADDER
    assert ladder_for("英语", known) == MEMORY_LADDER
    assert ladder_for("科学", known) == MEMORY_LADDER
    with pytest.raises(ValueError, match="未配置复习阶梯"):
        ladder_for("信息技术", known)


def test_daofa_alias_merges_into_moral_and_law() -> None:
    known = {"道德与法治", "语文"}
    assert canonical_subject("道法", known) == "道德与法治"
    assert canonical_subject(" 道法 ", known) == "道德与法治"
    assert canonical_subject("道德与法治", known) == "道德与法治"
    assert canonical_subject("道法", {"语文"}) is None


def test_invalid_state_or_ladder_is_rejected() -> None:
    with pytest.raises(ValueError, match="rung"):
        decide(ReviewState(rung=3, times_wrong=1, trailing_correct=0), correct=True, completed_on=DAY)
    with pytest.raises(ValueError, match="计数"):
        decide(ReviewState(rung=0, times_wrong=-1, trailing_correct=0), correct=True, completed_on=DAY)
    with pytest.raises(ValueError, match="阶梯"):
        decide(initial_state(), correct=True, completed_on=DAY, ladder=())
    with pytest.raises(ValueError, match="基础间隔"):
        review_interval(0)


def test_mastery_state_classifies_pending_consolidating_graduated() -> None:
    assert mastery_state(initial_state()) == "pending"
    # rung0 但错数已清零、连对未满 3：仍属待复习
    assert mastery_state(ReviewState(0, 0, 2)) == "pending"
    assert mastery_state(ReviewState(1, 0, 1)) == "consolidating"
    assert mastery_state(ReviewState(2, 1, 0)) == "consolidating"
    assert mastery_state(ReviewState(2, 0, 3)) == "graduated"
    # 连对够但错数未归零：不毕业，按 rung 归类
    assert mastery_state(ReviewState(2, 1, 3)) == "consolidating"


def test_mastery_state_matches_decide_graduation() -> None:
    state = initial_state()
    for _ in range(3):
        decision = decide(state, correct=True, completed_on=DAY)
        state = decision.state
    assert decision.graduated is True
    assert mastery_state(state) == "graduated"
