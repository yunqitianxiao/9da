DRINKS = [
    dict(id="baijiu", name="川派浓香白酒", place="四川", kind="蒸馏", flavor="醇厚", price=68, axes=[.90,.75,.50], food="干煸四季豆、川味卤菜", story="浓香型川酒借助泥窖发酵，常见粮香与窖香。川菜席间的敬酒礼，也可以用茶代酒。"),
    dict(id="jiangxiang", name="酱香型白酒", place="贵州茅台镇", kind="蒸馏", flavor="醇厚", price=128, axes=[.94,.88,.45], food="酱牛肉、烤乳猪", story="以高粱与小麦高温制曲、多次蒸煮发酵而成，入口酱香浓郁、回味悠长。"),
    dict(id="huangjiu", name="绍兴黄酒", place="浙江绍兴", kind="发酵", flavor="醇厚", price=35, axes=[.45,.58,.64], food="糟鸡、清蒸鱼", story="绍兴黄酒用糯米等原料酿制，可常温品尝，也有温饮的习惯。"),
    dict(id="mijiu", name="桂花米酒", place="苏州", kind="发酵", flavor="果香", price=28, axes=[.22,.30,.68], food="糖藕、酒酿圆子", story="低度糯米发酵后浸入金桂香气，甜润柔和，适合微醺小酌与甜点搭配。"),
    dict(id="sake", name="清酒", place="日本", kind="发酵", flavor="清爽", price=56, axes=[.38,.34,.75], food="盐烤鱼、豆腐", story="米、水与米麴参与酿造。不同精米程度与工艺会带来不同香气。"),
    dict(id="umeshu", name="和歌山梅酒", place="日本", kind="发酵", flavor="果香", price=48, axes=[.28,.40,.66], food="炸鸡、梅子茶泡饭", story="青梅在酒液中缓慢浸渍熟陈，酸甜平衡，加冰或兑苏打水都很爽口。"),
    dict(id="whisky", name="苏格兰威士忌", place="苏格兰", kind="蒸馏", flavor="醇厚", price=78, axes=[.82,.86,.18], food="烤蘑菇、黑巧克力", story="常见风味来自谷物、蒸馏与橡木桶，也可能有泥煤烟熏气息。"),
    dict(id="gin", name="伦敦干金酒", place="英国", kind="蒸馏", flavor="清爽", price=62, axes=[.76,.42,.35], food="烟熏三文鱼、柠檬塔", story="以杜松子为核心植物香料蒸馏，带有柑橘皮与草本清香，常用于汤力特调。"),
    dict(id="redwine", name="勃艮第红葡萄酒", place="法国勃艮第", kind="发酵", flavor="果香", price=88, axes=[.42,.30,.37], food="烤鸭、菌菇炖菜", story="黑皮诺是当地红葡萄酒的代表品种之一，不同地块常有不同风味。"),
    dict(id="whitewine", name="夏布利白葡萄酒", place="法国勃艮第", kind="发酵", flavor="清爽", price=82, axes=[.36,.26,.72], food="清蒸生蚝、白灼虾", story="霞多丽在冷凉石灰岩风土中孕育出清冽酸度与矿物感，适合搭配海鲜。"),
    dict(id="champagne", name="香槟起泡酒", place="法国香槟区", kind="发酵", flavor="清爽", price=138, axes=[.34,.28,.78], food="炸薯条、奶酪拼盘", story="瓶中二次发酵带来绵密气泡与烤面包、青苹果香气，适合聚会开场。"),
    dict(id="ipa", name="精酿 IPA 啤酒", place="美国波特兰", kind="发酵", flavor="果香", price=32, axes=[.26,.65,.48], food="辣子鸡、美式汉堡", story="大量投入酒花带来西柚、百香果与松针风味，微苦回甘，配辛辣菜肴很解腻。"),
    dict(id="stout", name="世涛黑啤", place="爱尔兰", kind="发酵", flavor="醇厚", price=36, axes=[.24,.78,.42], food="黑椒牛排、黑巧克力", story="使用烘焙大麦芽酿造，呈现深琥珀黑色泽与咖啡、可可般的绵密泡沫。"),
    dict(id="spritz", name="柚香气泡特调", place="成都", kind="无酒精", flavor="果香", price=24, axes=[.00,.22,.58], food="凉拌黄瓜、柑橘沙拉", story="柚子、莱姆与苏打水搭出清新的口感，也适合选择无酒精饮品的朋友。"),
    dict(id="oolong_spark", name="冷萃乌龙气泡茶", place="福建武夷山", kind="无酒精", flavor="清爽", price=22, axes=[.00,.28,.76], food="清蒸鱼、椒麻鸡", story="岩茶冷萃保留兰花香与茶多酚，注入气泡后如起泡酒般爽口，零酒精零负担。"),
]

PEOPLE = []

VENUES = [
    dict(name="巷口微醺小馆", city="成都", area="玉林", venue="玉林西路", style="小馆 · 含无酒精特调"),
    dict(name="东郊夜航", city="成都", area="东郊记忆", venue="东郊记忆创意园", style="音乐 · 精酿酒馆"),
    dict(name="杯里山色", city="成都", area="春熙路", venue="春熙路商圈", style="餐酒 · 风土下酒菜"),
    dict(name="琥珀客厅", city="上海", area="静安", venue="富民路街区", style="威士忌 · 清酒沙龙"),
    dict(name="北平风土局", city="北京", area="三里屯", venue="亮马河畔", style="自然酒 · 慢聊餐吧"),
    dict(name="南国柑橘社", city="广州", area="珠江新城", venue="六运小区", style="果味精酿 · 粤式小食"),
    dict(name="湖畔桂酿", city="杭州", area="西湖", venue="南山路", style="米酒 · 茶酒特调"),
    dict(name="江畔琥珀", city="重庆", area="观音桥", venue="北仓文创街区", style="江湖餐酒 · 晚风露台"),
    dict(name="湾风精酿站", city="深圳", area="南山", venue="华侨城创意园", style="精酿 · 零酒精气泡茶"),
    dict(name="海风麦芽屋", city="青岛", area="市南", venue="奥帆中心海滨长廊", style="鲜啤 · 无酒精果味特调"),
    dict(name="五四晚风露台", city="青岛", area="五四广场", venue="香港中路商圈", style="海景餐酒 · 慢聊清吧"),
    dict(name="麓山茶酒社", city="长沙", area="岳麓", venue="后湖艺术园", style="果酒 · 湘味下酒小食"),
    dict(name="黎黄陂微醺馆", city="武汉", area="江岸", venue="黎黄陂路历史街区", style="精酿 · 汉口老街清吧"),
    dict(name="大雁塔桂酿坊", city="西安", area="曲江", venue="大唐不夜城旁", style="米酒 · 陕味餐酒"),
    dict(name="颐和梧桐小馆", city="南京", area="鼓楼", venue="颐和路公馆区", style="自然酒 · 江南小食"),
    dict(name="平江桂花酒肆", city="苏州", area="姑苏", venue="平江路水巷", style="桂花米酒 · 苏式茶点"),
]

EVENTS = []
