import asyncio

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db.models import (
    Difficulty,
    LearningPath,
    PathNode,
    Pattern,
    Problem,
    TestCase,
    Topic,
)
from db.session import AsyncSessionLocal, init_db


async def seed_initial_content(db: AsyncSession) -> None:
    existing_topic = (await db.execute(select(Topic).limit(1))).scalar_one_or_none()
    if existing_topic is not None:
        return

    arrays_topic = Topic(
        slug="arrays-and-strings",
        name="Arrays & Strings",
        description="Contiguous indexing, two pointers, sliding window, and prefix sums.",
        sort_order=1,
    )
    searching_topic = Topic(
        slug="searching-and-sorting",
        name="Searching & Sorting",
        description="Binary search invariants, linear scan, and comparison-based sorting.",
        sort_order=2,
    )
    trees_topic = Topic(
        slug="trees-and-heaps",
        name="Trees & Heaps",
        description="Binary search trees, traversals, and priority-queue invariants.",
        sort_order=3,
    )
    db.add_all([arrays_topic, searching_topic, trees_topic])
    await db.flush()

    binary_search_pattern = Pattern(
        slug="binary-search",
        name="Binary Search",
        summary="Halve a monotonic search space at each step using a loop invariant.",
        when_to_use="Sorted arrays or monotonic predicate boundaries.",
        invariant="Target, if present, always remains within [left, right].",
        expected_complexity={"time": "O(log n)", "space": "O(1)"},
        template_code={
            "python": (
                "def binary_search(nums: list[int], target: int) -> int:\n"
                "    left, right = 0, len(nums) - 1\n"
                "    while left <= right:\n"
                "        mid = (left + right) // 2\n"
                "        if nums[mid] == target:\n"
                "            return mid\n"
                "        if nums[mid] < target:\n"
                "            left = mid + 1\n"
                "        else:\n"
                "            right = mid - 1\n"
                "    return -1\n"
            )
        },
        viz_engine_key="binary-search-run",
        sort_order=1,
    )
    two_pointers_pattern = Pattern(
        slug="two-pointers",
        name="Two Pointers",
        summary="Maintain two coordinated indices to scan a sequence in linear time.",
        when_to_use="Sorted pair sums, in-place partitioning, or palindrome checks.",
        invariant="Elements outside [left, right] have already been safely ruled out.",
        expected_complexity={"time": "O(n)", "space": "O(1)"},
        template_code={
            "python": (
                "def two_sum_sorted(nums: list[int], target: int) -> list[int]:\n"
                "    left, right = 0, len(nums) - 1\n"
                "    while left < right:\n"
                "        total = nums[left] + nums[right]\n"
                "        if total == target:\n"
                "            return [left, right]\n"
                "        if total < target:\n"
                "            left += 1\n"
                "        else:\n"
                "            right -= 1\n"
                "    return []\n"
            )
        },
        viz_engine_key="linear-search-run",
        sort_order=2,
    )
    db.add_all([binary_search_pattern, two_pointers_pattern])
    await db.flush()

    bs_problem = Problem(
        slug="binary-search-index",
        title="Find Target Index with Binary Search",
        difficulty=Difficulty.EASY,
        estimated_minutes=15,
        statement_md=(
            "Given a sorted list of distinct integers `nums` and an integer `target`, "
            "return the 0-based index of `target` if it exists, or `-1` otherwise."
        ),
        objectives=[
            "Maintain the closed interval invariant [left, right]",
            "Avoid off-by-one infinite loops when updating bounds",
        ],
        constraints_md="- `1 <= len(nums) <= 10^4`\n- `nums` is strictly increasing",
        examples=[
            {"input": {"nums": [3, 9, 14, 21, 35], "target": 21}, "output": 3},
            {"input": {"nums": [3, 9, 14, 21, 35], "target": 10}, "output": -1},
        ],
        starter_code={"python": "def solve(nums: list[int], target: int) -> int:\n    pass\n"},
        function_signature={
            "name": "solve",
            "params": [{"name": "nums", "type": "list[int]"}, {"name": "target", "type": "int"}],
            "returns": "int",
        },
        expected_complexity={"time": "O(log n)", "space": "O(1)"},
        hints=[
            {"level": 1, "text": "Compare the middle element against target to discard half the array."},
            {"level": 2, "text": "Check whether your loop condition is `left <= right` or `left < right`."},
            {"level": 3, "text": "Use `mid = (left + right) // 2` and move `left = mid + 1` or `right = mid - 1`."},
        ],
        viz_engine_key="binary-search-run",
        is_published=True,
        topics=[searching_topic],
        patterns=[binary_search_pattern],
    )
    db.add(bs_problem)
    await db.flush()

    db.add_all(
        [
            TestCase(
                problem_id=bs_problem.id,
                input={"nums": [3, 9, 14, 21, 35], "target": 21},
                expected_output=3,
                is_sample=True,
                is_hidden=False,
                sort_order=1,
            ),
            TestCase(
                problem_id=bs_problem.id,
                input={"nums": [3, 9, 14, 21, 35], "target": 10},
                expected_output=-1,
                is_sample=True,
                is_hidden=False,
                sort_order=2,
            ),
            TestCase(
                problem_id=bs_problem.id,
                input={"nums": [42], "target": 42},
                expected_output=0,
                is_sample=False,
                is_hidden=True,
                sort_order=3,
            ),
        ]
    )

    foundations_path = LearningPath(
        slug="python-dsa-foundations",
        title="Python DSA Foundations",
        description="Core patterns from array indexing and binary search to trees and graphs.",
        level="BEGINNER",
        is_published=True,
    )
    db.add(foundations_path)
    await db.flush()

    pattern_node = PathNode(
        path_id=foundations_path.id,
        position=1,
        node_type="PATTERN",
        pattern_id=binary_search_pattern.id,
        title="Pattern: Binary Search",
    )
    db.add(pattern_node)
    await db.flush()

    problem_node = PathNode(
        path_id=foundations_path.id,
        position=2,
        node_type="PROBLEM",
        problem_id=bs_problem.id,
        title="Practice: Find Target Index with Binary Search",
        prerequisite_node_id=pattern_node.id,
    )
    db.add(problem_node)
    await db.commit()


async def _main() -> None:
    await init_db()
    async with AsyncSessionLocal() as session:
        await seed_initial_content(session)


if __name__ == "__main__":
    asyncio.run(_main())
