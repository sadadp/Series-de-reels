import json
HERO = {"shirt": 0x2f7f6f, "hat": "explorer"}; VIEW = {"shirt": 0xd9534f}; SCI = {"shirt": 0xffffff, "glasses": True}; DIG = {"shirt": 0xc9a24a, "hat": "explorer"}
def cam(p0, l0, p1=None, l1=None, f0=40, f1=None): return {"p0": p0, "l0": l0, "p1": p1 or p0, "l1": l1 or l0, "f0": f0, "f1": f1 if f1 is not None else f0}
def act(opts, pos, rotY=0, mood="smile", pose="idle", **kw): return {"opts": opts, "pos": pos, "rotY": rotY, "mood": mood, "pose": pose, **kw}
def card(text=None, at=None, until=None, kind="stat", color="y", y=520, label=None, sub=None, count=None, frm=0, dec=0, suffix="", rot=0, x=540):
    d = {"kind": kind, "color": color, "y": y, "x": x, "rot": rot}
    for k, v in (("text", text), ("at", at), ("until", until), ("label", label), ("sub", sub), ("count", count), ("suffix", suffix)):
        if v not in (None, ""): d[k] = v
    if count is not None: d["from"] = frm; d["dec"] = dec
    return d
S = []
def sc(w, set_, cam_, actors=(), cards=(), props=(), **kw): S.append({"w": w, "set": set_, "cam": cam_, "actors": list(actors), "cards": list(cards), "props": list(props), **kw})
TOMB_WIDE_FAR = cam([.5, 1.7, 8.2], [-.2, 2.1, -1.0], f0=44); 
sc(0, "tomb", cam([.5, 1.7, 8.2], [-.2, 2.1, -1.0], [.2, 1.9, 5.4], [0, 1.9, -2.2], 44, 40), [act(HERO, [-2.2, 0, .5], .5, "smile", "present")])
sc(5, "tomb", cam([1.6, 2.5, 6.6], [-.3, 2.4, 1], [.5, 2.5, 5.0], [-.3, 2.4, 1], 34, 32), [act(HERO, [-.4, 0, 1.8], .2, "wow", "hold")], [card(count=3000, at=8, until=10, y=520, label="The legend says", sub="years old", suffix="")], hideJar=False)
sc(11, "kitchen", cam([1.5, 2.2, 5.5], [-.3, 2.3, -1.2], [.5, 2.4, 4.2], [-.3, 2.3, -1.2], 36, 34), [act(VIEW, [-1.0, 0, -1.2], .3, "smug", "idle")])
sc(14, "kitchen", cam([-1.6, 2.0, 5.2], [.2, 2.4, -1.2], [-.4, 2.3, 4.0], [.2, 2.4, -1.2], 38, 34), [act(VIEW, [-.2, 0, -1.4], -.15, "smug", "point")])
sc(20, "tomb", cam([2.0, 1.8, 7.0], [-.6, 2.0, 0], [.6, 2.3, 5.2], [-.8, 2.1, .4], 42, 36), [act(HERO, [-1.3, 0, 1.4], .35, "worry", "shrug")], [card("MYTH?", at=25, kind="stamp", color="r", rot=-6, y=560)])
sc(26, "kitchen", cam([1.2, 2.5, 5.2], [-.2, 2.3, -1.2], [.0, 2.4, 3.8], [-.2, 2.4, -1.2], 36, 33), [act(VIEW, [-.8, 0, -1.1], .25, "grin", "thumbs")], [card("REAL", at=29, kind="stamp", color="g", rot=5, y=560)])
sc(30, "kitchen", cam([2.6, 2.2, 4.6], [1.2, 2.2, -4.6], [1.8, 2.5, 2.4], [1.2, 2.3, -4.6], 36, 30), [act(VIEW, [-1.6, 0, -2.0], .6, "grin", "present")], [card("NEVER SPOILS", at=32, kind="stat", color="y", y=520)])
sc(34, "kitchen", cam([-1.0, 3.6, 4.0], [2.5, 4.0, -5.5], [3.0, 3.6, 4.0], [4.5, 4.2, -5.5], 38, 36), [], [card("FOREVER", at=40, kind="stat", color="k", y=520, label="Practically")], hideJar=True)
sc(41, "lab", cam([1.0, 2.4, 6.0], [0, 2.3, 0], [.3, 2.4, 4.6], [0, 2.3, 0], 38, 34), [act(SCI, [-.6, 0, -.5], .2, "worry", "think")])
sc(46, "micro", cam([0, 2.8, 7.5], [0, 2.2, -1.5], [0, 2.4, 5.6], [0, 2.1, -1.5], 42, 38), [], [card(count=18, at=50, until=52, label="Honey is only about", sub="water", suffix="%", color="b", y=480)], fxp={"thirsty": True, "fade": [0, 0]})
sc(53, "micro", cam([-2.0, 2.2, 6.0], [-.4, 2.0, -1.0], [1.8, 2.6, 6.0], [.2, 2.0, -1.0], 40, 40), [], [card("NO WATER", at=59, kind="stat", color="r", y=480, sub="to drink")], fxp={"thirsty": True, "fade": [0, .15]})
sc(62, "micro", cam([0, 3.4, 6.0], [0, 2.2, -1.0], [0, 2.4, 7.2], [0, 2.1, -1.0], 40, 44), [], [card("LOW WATER", at=62, kind="stat", color="k", y=480, label="Trick #1")], fxp={"thirsty": True, "fade": [.15, .3]})
sc(69, "lab", cam([-1.5, 2.6, 5.2], [-1.2, 2.7, -1.0], [-.6, 2.6, 4.0], [-1.0, 2.7, -1.0], 38, 34), [act(SCI, [-.2, 0, -.4], -.1, "smug", "point")], [card("ACIDIC", at=72, until=76, kind="stamp", color="y", y=520, rot=-4), card("pH 3–4.5", at=77, kind="stat", color="g", y=520, label="Honey")])
sc(83, "micro", cam([2.0, 2.5, 6.5], [0, 2.0, -1.0], [-1.0, 2.4, 5.0], [0, 1.8, -1.0], 40, 38), [], [card("CAN'T SURVIVE", at=85, kind="stat", color="r", y=480)], fxp={"thirsty": True, "fade": [.3, 1.0]})
sc(88, "lab", cam([.8, 2.5, 5.0], [-.2, 2.45, 0], [.2, 2.5, 3.6], [-.2, 2.45, 0], 34, 30), [act(SCI, [-.2, 0, .2], .1, "wow", "up")], [card("PLOT TWIST", at=93, kind="stamp", color="k", rot=4, y=520)])
sc(96, "meadow", cam([-5.0, 2.4, 3.0], [-1.5, 1.8, -3.5], [3.0, 2.0, 3.5], [-1.5, 1.8, -3.5], 44, 40), [], [card("ENZYME", at=99, until=103, kind="item", color="y", y=520), card("H2O2", at=107, kind="stat", color="w", y=520, sub="hydrogen peroxide")])
sc(112, "kitchen", cam([2.6, 1.8, 4.2], [1.2, 2.3, -4.6], [1.4, 2.2, 3.4], [1.2, 2.3, -4.6], 38, 32), [act(VIEW, [-1.4, 0, -1.6], .5, "grin", "present")], [card("NATURAL ANTISEPTIC", at=114, kind="item", color="g", y=520)])
sc(118, "tomb", cam([-2.0, 1.9, 7.4], [-.2, 2.1, -1.0], [-.6, 2.0, 5.6], [-.4, 2.0, -.5], 44, 38), [act(HERO, [-1.0, 0, .8], .3, "worry", "shrug")], [])
sc(126, "tomb", cam([1.8, 2.3, 6.0], [-.4, 2.3, .4], [.6, 2.3, 4.6], [-.4, 2.3, .4], 38, 33), [act(HERO, [-.6, 0, 1.2], .25, "angry", "point")], [card("NO SOURCE", at=132, kind="stat", color="r", y=520, sub="for the tasting scene")])
sc(135, "tomb", cam([0, 2.6, 8.0], [0, 2.3, -1.0], [0, 2.4, 6.2], [0, 2.3, -1.0], 44, 40), [act(HERO, [-2.0, 0, .6], .5, "worry", "present")], [card("THE JAR ?", at=140, kind="item", color="w", y=360), card("THE ARCHAEOLOGIST ?", at=142, kind="item", color="w", y=520), card("THE LAB TEST ?", at=146, kind="item", color="w", y=680)])
sc(147, "dig", cam([-2.5, 2.0, 7.0], [0, 1.6, -2.0], [1.0, 1.9, 5.4], [0, 1.4, -2.0], 42, 36), [act(DIG, [2.0, 0, .2], -.55, "wow", "present")], [card(count=5500, at=155, until=159, label="Oldest honey ever found", sub="years old", color="y", y=480)])
sc(160, "dig", cam([3.0, 3.2, 5.0], [0, .8, -2.2], [-3.0, 2.4, 5.0], [0, .8, -2.2], 38, 36), [act(DIG, [-2.0, 0, .0], .6, "smile", "point")], [card("GEORGIA", at=165, kind="stat", color="b", y=480, sub="a woman's tomb")])
sc(166, "dig", cam([.6, 1.6, 3.6], [0, .8, -2.2], [-.2, 1.5, 2.4], [0, .8, -2.2], 38, 30), [act(DIG, [2.2, 0, 1.0], -.7, "smug", "think")], [card("RESIDUE", at=173, kind="stat", color="r", y=480, sub="not a jar of honey")])
sc(177, "dig", cam([-2.0, 2.0, 5.5], [0, 1.2, -2.2], [-.5, 1.6, 3.5], [0, 1.0, -2.2], 40, 34), [act(DIG, [1.8, 0, 1.2], -.6, "wow", "up")], [card("POLLEN", at=180, kind="stat", color="g", y=480, label="Identified by its")])
sc(181, "kitchen", cam([-1.0, 2.4, 5.0], [.2, 2.4, -1.2], [-.2, 2.5, 3.8], [.2, 2.4, -1.2], 38, 34), [act(VIEW, [-.5, 0, -1.2], -.1, "smile", "wave")], [card("SAVE THIS", at=183, kind="stat", color="k", y=500, label="Remember 3 things")])
sc(185, "kitchen", cam([2.2, 2.2, 6.0], [.4, 2.4, -1.2], [-1.0, 2.8, 4.6], [.4, 2.5, -1.2], 40, 36), [act(VIEW, [-.2, 0, -1.2], -.1, "grin", "idle", pose2="thumbs", pose2At=.45)], [card("1  LOW WATER", at=186, kind="item", color="b", y=340), card("2  HIGH ACIDITY", at=188, kind="item", color="y", y=500), card("3  NATURAL PEROXIDE", at=190, kind="item", color="g", y=660)])
sc(201, "tomb", cam([-1.5, 2.0, 7.2], [0, 2.0, -1.0], [.5, 2.1, 5.4], [0, 2.0, -1.0], 44, 38), [act(HERO, [-1.4, 0, .7], .4, "worry", "think")])
sc(212, "tomb", cam([.8, 2.5, 6.2], [-.4, 2.6, 1.6], [.2, 2.55, 4.8], [-.4, 2.6, 1.6], 34, 30), [act(HERO, [-.5, 0, 1.8], .15, "wow", "hold")], [card("WOULD YOU TASTE IT?", at=214, kind="stat", color="k", y=500)])
sc(217, "kitchen", cam([1.0, 2.2, 5.0], [.2, 2.3, -1.2], [.3, 2.3, 3.8], [.2, 2.3, -1.2], 36, 33), [act(VIEW, [-.6, 0, -1.2], .15, "smug", "present")])
sc(220, "tomb", cam([.2, 1.9, 5.4], [0, 1.9, -2.2], [.5, 1.7, 8.2], [-.2, 2.1, -1.0], 40, 44), [act(HERO, [-2.2, 0, .5], .5, "smile", "present")])
hi = [8, 9, 25, 29, 32, 40, 50, 51, 72, 108, 116, 132, 154, 155, 156, 157, 165, 173, 185, 186, 187, 188, 189, 190]
json.dump({"title": "Honey never spoils... or does it?", "highlight": hi, "scenes": S}, open("videos/honey-myth/storyboard.json", "w"), indent=1)
print(len(S), "scenes")
