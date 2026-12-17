"""Deterministic catalogue agents with ranked ballots and a runoff."""
from catalog import DRINKS


def recommend(mode, flavor, kind, budget, context):
    candidates = [drink for drink in DRINKS
                  if drink["price"] <= budget and kind in ("都可以", drink["kind"])]
    if not candidates:
        return {"ranking": [], "agents": []}

    def taste(drink):
        return (1 if drink["flavor"] == flavor else .2,
                f'目录风味为{drink["flavor"]}，你选择了{flavor}。')

    def pairing(drink):
        return (drink["axes"][2] if context == "配晚餐" else
                1 if context == "聊天" and drink["kind"] == "无酒精" else .5,
                f'可搭配{drink["food"]}。')

    def value(drink):
        return (1 - drink["price"] / budget,
                f'参考价 ¥{drink["price"]}，预算剩余 ¥{budget - drink["price"]:g}。')

    def origin(drink):
        rarity = sum(other["place"] == drink["place"] for other in candidates)
        return (1 / rarity, f'来自{drink["place"]}，属于{drink["kind"]}类。')

    roles = {"风味顾问": taste, "餐桌搭配师": pairing, "预算顾问": value, "风土导览": origin}
    id_map = {drink["id"]: drink for drink in candidates}
    scores = {name: {key: metric(drink) for key, drink in id_map.items()}
              for name, metric in roles.items()}

    def personal(key):
        return sum(scores[name][key][0] * weight
                   for name, weight in zip(roles, (.6, .22, .14, .04)))

    preferred = sorted(id_map, key=personal, reverse=True)
    if mode.startswith("单"):
        return {"ranking": [{"id": key, "score": round(personal(key) * 100)} for key in preferred[:3]],
                "agents": [], "reason": " ".join(scores[name][preferred[0]][1] for name in roles)}

    totals = {key: sum(
        sum((ballot[key][0] > ballot[other][0]) + .5 * (ballot[key][0] == ballot[other][0])
            for other in id_map if other != key)
        for ballot in scores.values()) for key in id_map}
    shortlist = sorted(preferred, key=totals.get, reverse=True)
    finalists = shortlist[:2]
    votes = dict.fromkeys(finalists, 0)
    agents = []
    for name, ballot in scores.items():
        first = max(preferred, key=lambda key: ballot[key][0])
        best = max(ballot[key][0] for key in finalists)
        choices = [key for key in finalists if ballot[key][0] == best]
        for key in choices:
            votes[key] += 1 / len(choices)
        agents.append({"name": name, "first": first, "reason": ballot[first][1],
                       "runoff": choices, "runoff_reason": " ".join(ballot[key][1] for key in choices if key != first)})
    ranking = sorted(finalists, key=votes.get, reverse=True) + shortlist[2:]
    return {"ranking": [{"id": key, "score": totals[key], "votes": votes.get(key)} for key in ranking[:3]],
            "agents": agents, "reason": "各角色独立排序，两项入围后再投票。同票时沿用第一轮名次。"}
