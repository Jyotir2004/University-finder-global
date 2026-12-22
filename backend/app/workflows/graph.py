from typing import Any, Dict

from langgraph.graph import END, START, StateGraph
from sqlalchemy.orm import Session

from app.workflows.agents import make_nodes
from app.workflows.state import UniversityState


def _route_after_conversation(state: UniversityState) -> str:
    """Conditional routing so only relevant agents run per student intent."""
    intent = state.get("intent") or "collect_profile"

    if intent == "discover_universities":
        return "university_discovery_agent"
    if intent == "scholarships":
        return "scholarship_agent"
    if intent == "locations":
        return "location_agent"
    if intent == "budget":
        return "budget_analysis_agent"
    if intent == "application_plan":
        return "application_planner_agent"
    return END


def _route_after_scholarship(state: UniversityState) -> str:
    if state.get("intent") == "discover_universities":
        return "budget_analysis_agent"
    return END


def _route_after_budget(state: UniversityState) -> str:
    if state.get("intent") == "discover_universities":
        return "location_agent"
    return END


def _route_after_location(state: UniversityState) -> str:
    if state.get("intent") == "discover_universities":
        return "recommendation_agent"
    return END


def build_graph(db: Session):
    nodes = make_nodes(db)
    graph = StateGraph(UniversityState)

    for name, fn in nodes.items():
        graph.add_node(name, fn)

    graph.add_edge(START, "conversation_agent")
    graph.add_conditional_edges(
        "conversation_agent",
        _route_after_conversation,
        {
            "university_discovery_agent": "university_discovery_agent",
            "scholarship_agent": "scholarship_agent",
            "location_agent": "location_agent",
            "budget_analysis_agent": "budget_analysis_agent",
            "application_planner_agent": "application_planner_agent",
            END: END,
        },
    )

    graph.add_edge("university_discovery_agent", "course_matching_agent")
    graph.add_edge("course_matching_agent", "eligibility_agent")
    graph.add_edge("eligibility_agent", "scholarship_agent")
    graph.add_conditional_edges(
        "scholarship_agent",
        _route_after_scholarship,
        {"budget_analysis_agent": "budget_analysis_agent", END: END},
    )
    graph.add_conditional_edges(
        "budget_analysis_agent",
        _route_after_budget,
        {"location_agent": "location_agent", END: END},
    )
    graph.add_conditional_edges(
        "location_agent",
        _route_after_location,
        {"recommendation_agent": "recommendation_agent", END: END},
    )
    graph.add_edge("recommendation_agent", "application_planner_agent")
    graph.add_edge("application_planner_agent", END)

    return graph.compile()


async def run_university_workflow(db: Session, initial_state: Dict[str, Any]) -> Dict[str, Any]:
    app = build_graph(db)
    return await app.ainvoke(initial_state)
