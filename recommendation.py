"""DeepSeek-powered multi-agent debate and deterministic fallback recommender."""
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen

from catalog import DRINKS

DEEPSEEK_URL = os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com").rstrip("/") + "/chat/completions"
DEEPSEEK_MODEL = os.environ.get("DEEPSEEK_MODEL", "deepseek-chat")
KEY_FILE = Path(__file__).resolve().parent / "data" / "deepseek.key"
GATEWAY_KEY_FILE = KEY_FILE.with_name("openai-next.key")
GATEWAY_URL = "https://api.openai-next.com/v1/chat/completions"
GATEWAY_MODEL = "spark-x2.6"
AGENT_NAMES = ("风味顾问", "餐桌搭配师", "预算顾问", "风土导览")


def _deepseek_key():
    env = os.environ.get("DEEPSEEK_API_KEY", "").strip()
    if env:
        return env
    if KEY_FILE.is_file():
        return KEY_FILE.read_text().strip()
    return ""


def _deepseek_recommend(mode, flavor, kind, budget, context, city, candidates):
    if GATEWAY_KEY_FILE.is_file():
        url = GATEWAY_URL
        model = GATEWAY_MODEL
        key = GATEWAY_KEY_FILE.read_text().strip()
    else:
        url = DEEPSEEK_URL
        model = DEEPSEEK_MODEL
        key = _deepseek_key()
    if not key:
        return None
    id_map = {drink["id"]: drink for drink in candidates}
    catalog_view = [
        {
            "id": d["id"],
            "name": d["name"],
            "place": d["place"],
            "kind": d["kind"],
            "flavor": d["flavor"],
            "price": d["price"],
            "food": d["food"],
        }
        for d in candidates
    ]
    is_multi = not mode.startswith("单")
    if is_multi:
        prompt = (
            f"你是酒搭应用的 DeepSeek 多智能体博弈推荐引擎。用户当前所在城市：{city}，"
            f"偏好风味：{flavor}，工艺类型：{kind}，预算上限：{budget}元，饮用场景：{context}。\n"
            f"请严格从以下候选饮品列表中选择（只能使用列表中的 id）：\n{json.dumps(catalog_view, ensure_ascii=False)}\n\n"
            "请模拟四位独立顾问（风味顾问、餐桌搭配师、预算顾问、风土导览）先各自独立评估并选出首选（first），"
            "再选出得分最高的 2 款入围决选（finalists），由四位顾问对这 2 款进行二轮投票决出最终排名。\n"
            "请严格输出 JSON 对象，格式如下：\n"
            '{"reason":"一句总结博弈结论（25-50字）",'
            '"ranking":[{"id":"候选id","score":92,"votes":3}],'
            '"agents":['
            '{"name":"风味顾问","first":"候选id","reason":"40字内专业理由","runoff":["入围id1"],"runoff_reason":"决选投票理由"},'
            '{"name":"餐桌搭配师","first":"候选id","reason":"40字内专业理由","runoff":["入围id1"],"runoff_reason":"决选投票理由"},'
            '{"name":"预算顾问","first":"候选id","reason":"40字内专业理由","runoff":["入围id1"],"runoff_reason":"决选投票理由"},'
            '{"name":"风土导览","first":"候选id","reason":"40字内专业理由","runoff":["入围id1"],"runoff_reason":"决选投票理由"}'
            "]}"
        )
    else:
        prompt = (
            f"你是酒搭应用的 DeepSeek 专业侍酒与风味顾问。用户当前所在城市：{city}，"
            f"偏好风味：{flavor}，工艺类型：{kind}，预算上限：{budget}元，饮用场景：{context}。\n"
            f"请严格从以下候选饮品列表中选择最多 3 款（只能使用列表中的 id）：\n{json.dumps(catalog_view, ensure_ascii=False)}\n\n"
            "请严格输出 JSON 对象，格式如下：\n"
            '{"reason":"结合用户城市、场景与预算的推荐总结（45字内）",'
            '"ranking":[{"id":"候选id","score":95}]}'
        )

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "你是一个专业、克制、懂风土与餐酒搭配的酒饮推荐专家，只输出合法 JSON。"},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.4,
        "response_format": {"type": "json_object"},
    }
    req = Request(
        url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"},
    )
    with urlopen(req, timeout=18) as resp:
        raw = json.loads(resp.read().decode("utf-8"))
    content = raw["choices"][0]["message"]["content"]
    parsed = json.loads(content)

    valid_ranking = []
    seen = set()
    for item in parsed.get("ranking", []):
        did = item.get("id")
        if did in id_map and did not in seen:
            seen.add(did)
            entry = {"id": did, "score": int(item.get("score", 88))}
            if is_multi:
                entry["votes"] = item.get("votes", 1)
            valid_ranking.append(entry)
    if not valid_ranking:
        return None

    agents = []
    if is_multi:
        by_name = {a.get("name"): a for a in parsed.get("agents", []) if isinstance(a, dict)}
        top_ids = [r["id"] for r in valid_ranking[:2]]
        for name in AGENT_NAMES:
            a = by_name.get(name, {})
            first = a.get("first") if a.get("first") in id_map else top_ids[0]
            runoff = [r for r in (a.get("runoff") or []) if r in id_map] or [top_ids[0]]
            agents.append({
                "name": name,
                "first": first,
                "reason": str(a.get("reason") or f"综合推荐 {id_map[first]['name']}。"),
                "runoff": runoff,
                "runoff_reason": str(a.get("runoff_reason") or "综合表现更契合当前场景。"),
            })

    return {
        "ranking": valid_ranking[:3],
        "agents": agents,
        "reason": str(parsed.get("reason") or "DeepSeek 智能体已完成多维度评估与排序。"),
        "engine": f"DeepSeek ({DEEPSEEK_MODEL})",
    }


def _fallback_recommend(mode, flavor, kind, budget, context, candidates):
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
        return {
            "ranking": [{"id": key, "score": round(personal(key) * 100)} for key in preferred[:3]],
            "agents": [],
            "reason": " ".join(scores[name][preferred[0]][1] for name in roles),
            "engine": "本地规则引擎（回退）",
        }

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
        agents.append({
            "name": name,
            "first": first,
            "reason": ballot[first][1],
            "runoff": choices,
            "runoff_reason": " ".join(ballot[key][1] for key in choices if key != first) or "与首轮首选一致，维持推荐。",
        })
    ranking = sorted(finalists, key=votes.get, reverse=True) + shortlist[2:]
    return {
        "ranking": [{"id": key, "score": totals[key], "votes": votes.get(key)} for key in ranking[:3]],
        "agents": agents,
        "reason": "各角色独立排序，两项入围后再投票。同票时沿用第一轮名次。",
        "engine": "本地规则引擎（回退）",
    }


def recommend(mode, flavor, kind, budget, context, city="成都"):
    candidates = [drink for drink in DRINKS
                  if drink["price"] <= budget and kind in ("都可以", drink["kind"])]
    if not candidates:
        return {"ranking": [], "agents": [], "reason": "", "engine": f"DeepSeek ({DEEPSEEK_MODEL})"}
    try:
        ai_result = _deepseek_recommend(mode, flavor, kind, budget, context, city, candidates)
        if ai_result is not None:
            return ai_result
    except Exception:
        pass
    return _fallback_recommend(mode, flavor, kind, budget, context, candidates)
