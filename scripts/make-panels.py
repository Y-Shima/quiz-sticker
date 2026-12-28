"""poc4: 楕円パネル（ドーム）テンプレートを6色分生成する。

v3_warrior.png のオレンジ RGB(252,135,1) と sample.png の形状を参考に、
上部が半楕円（ドーム）・下部が角丸長方形のステッカー背景パネルを作る。
これをAIに「背景・レイアウト見本」として渡し、キャラとドット文字はAIに描かせる。

キャラタイプ6色:
  warrior=オレンジ / hero=青 / mage=紫 / healer=緑 / monk=赤 / gambler=黄
"""
from PIL import Image, ImageDraw

# 出力サイズ（本番は3:4。896x1200 相当にそろえる）
W, H = 896, 1200

# 6色（キャラタイプ→パネル色RGB）
COLORS = {
    "warrior": (252, 135, 1),    # オレンジ（v3実測）
    "hero":    (29, 103, 180),   # 青
    "mage":    (124, 58, 173),   # 紫
    "healer":  (34, 139, 76),    # 緑
    "monk":    (200, 40, 40),    # 赤
    "gambler": (235, 180, 20),   # 黄
}

# パネルのレイアウト（ステッカー全体に対する比率）
# - パネル全体の高さ＝画面縦の60%。底は画面の90%（下余白10%）→ てっぺんは30%。
# - 上部は「正円の半分（半円）」。横に潰した楕円にしない（半円の高さ＝パネル幅の半分）。
# - 下辺はフラット（角丸なし）。キャラ上半身は半円の上に乗る（はみ出す）。
PANEL_H_RATIO = 0.495  # 半円の下端(=直線部の始まり)が、ランク名の文字の上端(y=866)に来る高さ。てっぺんは肩の高さ
BOTTOM_MARGIN = 0.10   # 下の白余白
# 幅は広め（sample/v3実測 85%前後）。上は正円の半分なので半円の高さ＝パネル幅/2。
MARGIN_X = 0.075       # 左右の白縁（幅比）→ パネル幅 = 85%


def make_panel(color: tuple[int, int, int]) -> Image.Image:
    img = Image.new("RGBA", (W, H), (255, 255, 255, 0))  # 透過背景
    d = ImageDraw.Draw(img)

    left = int(W * MARGIN_X)
    right = int(W * (1 - MARGIN_X))
    panel_w = right - left
    bottom = int(H * (1 - BOTTOM_MARGIN))
    panel_h = int(H * PANEL_H_RATIO)
    top = bottom - panel_h

    # 半円（正円の上半分）: bbox を正方形にすることで真円の弧になる（楕円にしない）
    # 直径＝パネル幅 → 半円の高さ＝panel_w/2
    dome_h = panel_w // 2
    d.pieslice([left, top, right, top + panel_w], start=180, end=360, fill=color)

    # 半円の下端から底までを長方形で塗る（下辺フラット）
    d.rectangle([left, top + dome_h, right, bottom], fill=color)

    return img


if __name__ == "__main__":
    import os
    outdir = os.path.join(os.path.dirname(__file__), "..", "assets", "panels")
    os.makedirs(outdir, exist_ok=True)
    for name, color in COLORS.items():
        img = make_panel(color)
        path = os.path.join(outdir, f"panel_{name}.png")
        img.save(path)
        print(f"saved {path}  color={color}")
