# Recorta as quatro pranchas de colagem em cenas e peças.
# Uso: python ferramentas/recortar.py PASTA_COM_AS_PRANCHAS
# As pranchas precisam estar nomeadas verde.webp, mista.webp, amarela.webp e roxa.webp.
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

origem = Path(sys.argv[1])
destino = Path(__file__).resolve().parent.parent / 'img'
(destino / 'cenas').mkdir(parents=True, exist_ok=True)
(destino / 'pecas').mkdir(parents=True, exist_ok=True)
pranchas = {n: Image.open(origem / f'{n}.webp').convert('RGB') for n in ('verde', 'mista', 'amarela', 'roxa')}

# colunas e linhas de cada prancha (sem as divisórias)
GRADE = {
    'verde':   ([(7, 508), (517, 1020), (1029, 1530)], [(5, 507), (516, 1018)]),
    'mista':   ([(2, 510), (514, 1023), (1027, 1534)], [(2, 510), (514, 1022)]),
    'amarela': ([(3, 509), (516, 1021), (1028, 1533)], [(3, 509), (516, 1022)]),
    'roxa':    ([(3, 509), (515, 1022), (1026, 1533)], [(3, 509), (515, 1022)]),
}

def quadro(prancha, n):
    cols, lins = GRADE[prancha]
    x0, x1 = cols[(n - 1) % 3]; y0, y1 = lins[(n - 1) // 3]
    return (x0, y0, x1, y1)

# cena: (prancha, quadro, recorte opcional dentro da prancha)
CENAS = {
    'independencia': ('roxa', 1, None),
    'constituicao': ('roxa', 2, None),
    'equador': ('roxa', 3, None),
    'abdicacao': ('roxa', 6, None),
    'coroa': ('roxa', 5, None),
    'regentes': ('amarela', 1, None),
    'ato-adicional': ('amarela', 2, None),
    'cabanagem': ('amarela', 3, None),
    'males': ('amarela', 4, None),
    'farroupilha': ('amarela', 5, None),
    'balaiada': ('amarela', 6, (1028, 516, 1533, 750)),
    'maioridade': ('amarela', 6, (1028, 758, 1533, 1022)),
    'parlamento': ('verde', 1, None),
    'cafe-ferrovia': ('verde', 2, None),
    'guerra': ('verde', 3, None),
    'imprensa': ('verde', 4, None),
    # D. Pedro II estava na Europa em 13/05/1888: o recorte retira a figura dele, que aparece à esquerda
    'lei-aurea': ('verde', 5, (722, 516, 1020, 1018)),
    'republica': ('verde', 6, None),
    'trafico': ('mista', 3, None),
}
for nome, (p, n, caixa) in CENAS.items():
    pranchas[p].crop(caixa or quadro(p, n)).save(destino / 'cenas' / f'{nome}.webp', quality=86)

# peça: (prancha, polígono em pontos da prancha)
PECAS = {
    'locomotiva': ('verde', [(765, 405), (790, 335), (800, 300), (815, 295), (826, 232), (862, 232), (858, 262), (880, 262), (892, 285), (905, 272), (950, 280), (955, 305), (1020, 318), (1020, 400), (940, 398), (880, 425), (770, 425)]),
    'urna': ('mista', [(115, 368), (170, 335), (300, 332), (335, 360), (335, 488), (312, 498), (135, 498), (120, 485)]),
    'diploma': ('mista', [(1050, 268), (1238, 240), (1282, 462), (1262, 474), (1092, 490), (1086, 480)]),
    'constituicao-selos': ('roxa', [(528, 182), (672, 175), (700, 190), (972, 157), (998, 438), (850, 448), (848, 430), (590, 432), (575, 462), (556, 440)]),
    'coroa': ('roxa', [(735, 765), (760, 725), (812, 705), (850, 690), (842, 665), (862, 640), (884, 665), (876, 690), (920, 705), (975, 728), (998, 768), (975, 830), (960, 870), (890, 878), (795, 876), (760, 862), (752, 822)]),
    'prensa': ('verde', [(322, 618), (462, 595), (478, 668), (505, 688), (502, 775), (468, 800), (505, 830), (505, 912), (470, 915), (400, 925), (292, 905), (290, 862), (352, 820), (350, 745), (322, 735)]),
    'cafe': ('mista', [(1325, 905), (1358, 872), (1395, 862), (1432, 785), (1480, 775), (1532, 800), (1532, 905), (1480, 925), (1432, 960), (1402, 960), (1362, 935)]),
    'trono': ('amarela', [(1088, 890), (1110, 828), (1150, 818), (1152, 778), (1183, 765), (1214, 780), (1214, 818), (1256, 830), (1262, 905), (1245, 920), (1245, 960), (1105, 962), (1105, 912)]),
    'navio': ('mista', [(1048, 190), (1070, 150), (1150, 118), (1180, 80), (1240, 30), (1330, 25), (1360, 70), (1420, 95), (1440, 150), (1500, 175), (1495, 215), (1380, 232), (1240, 228), (1100, 232), (1052, 215)]),
    'dom-pedro-i': ('roxa', [(20, 505), (25, 420), (62, 330), (110, 290), (70, 235), (72, 170), (115, 128), (180, 118), (225, 150), (235, 225), (215, 262), (300, 300), (390, 180), (405, 140), (430, 142), (490, 5), (500, 12), (446, 155), (425, 195), (400, 200), (358, 330), (325, 395), (300, 505)]),
    'herdeiro': ('roxa', [(1028, 932), (1028, 868), (1075, 835), (1040, 790), (1033, 725), (1068, 683), (1128, 674), (1175, 700), (1180, 758), (1152, 815), (1150, 830), (1185, 862), (1192, 932)]),
    'mesa-regentes': ('amarela', [(182, 305), (190, 262), (216, 252), (214, 200), (252, 188), (278, 215), (292, 250), (318, 232), (332, 190), (386, 184), (404, 232), (426, 252), (432, 208), (478, 192), (506, 214), (508, 335), (478, 350), (300, 350), (250, 338), (246, 305)]),
    'pedro-ii-jovem': ('amarela', [(1292, 935), (1298, 900), (1335, 878), (1342, 862), (1303, 822), (1304, 760), (1345, 724), (1402, 718), (1440, 750), (1440, 828), (1414, 866), (1460, 886), (1466, 935)]),
}
for nome, (p, pontos) in PECAS.items():
    xs = [a for a, _ in pontos]; ys = [b for _, b in pontos]
    m = 12
    caixa = (min(xs) - m, min(ys) - m, max(xs) + m, max(ys) + m)
    larg, alt = caixa[2] - caixa[0], caixa[3] - caixa[1]
    local = [(a - caixa[0], b - caixa[1]) for a, b in pontos]
    mascara = Image.new('L', (larg * 2, alt * 2), 0)
    ImageDraw.Draw(mascara).polygon([(a * 2, b * 2) for a, b in local], fill=255)
    mascara = mascara.resize((larg, alt), Image.LANCZOS)
    borda = mascara.filter(ImageFilter.MaxFilter(11))  # borda de papel recortado
    saida = Image.new('RGBA', (larg, alt), (0, 0, 0, 0))
    saida.paste(Image.new('RGBA', (larg, alt), (251, 244, 228, 255)), (0, 0), borda)
    saida.paste(pranchas[p].crop(caixa).convert('RGBA'), (0, 0), mascara)
    saida.save(destino / 'pecas' / f'{nome}.webp', quality=90)

# folha de conferência das peças e cenas
itens = [destino / 'pecas' / f'{n}.webp' for n in ('herdeiro', 'mesa-regentes', 'pedro-ii-jovem')] + [destino / 'cenas' / n for n in ('lei-aurea.webp', 'balaiada.webp', 'maioridade.webp')]
folha = Image.new('RGB', (1500, 900), (60, 90, 120))
for i, f in enumerate(itens):
    im = Image.open(f).convert('RGBA'); im.thumbnail((290, 290))
    folha.paste(im, ((i % 5) * 300 + 5, (i // 5) * 300 + 5), im)
if len(sys.argv) > 2:
    folha.save(sys.argv[2])
print(len(CENAS), 'cenas e', len(PECAS), 'peças em', destino)
