from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = Path("docs")
OUT_DIR.mkdir(parents=True, exist_ok=True)

W, H = 2200, 1280
BG = (247, 245, 242)        # CloudWise Aurora warm ivory
CARD = (255, 255, 255)
BORDER = (225, 221, 213)
SIDEBAR = (20, 16, 33)      # Midnight purple
VIOLET = (109, 74, 255)     # Electric violet
VIOLET_SOFT = (239, 235, 255)
TEAL = (15, 184, 155)       # Aurora teal
TEAL_SOFT = (227, 248, 244)
AMBER = (217, 138, 28)
INK = (23, 20, 34)
MUTED = (95, 90, 112)


def load_font(size: int, bold: bool = False):
    candidates = [
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for c in candidates:
        if Path(c).exists():
            try:
                return ImageFont.truetype(c, size)
            except Exception:
                continue
    return ImageFont.load_default()


f_title = load_font(44, True)
f_sub = load_font(22, False)
f_h2 = load_font(24, True)
f_body = load_font(18, False)
f_small = load_font(16, False)
f_badge = load_font(15, True)

img = Image.new("RGB", (W, H), BG)
draw = ImageDraw.Draw(img)

# Top Header Band
draw.rectangle([0, 0, W, 148], fill=SIDEBAR)
draw.rounded_rectangle([64, 42, 128, 106], radius=16, fill=VIOLET)
draw.text((80, 52), "CW", fill=(255, 255, 255), font=load_font(26, True))
draw.text((152, 36), "CloudWise — Production System Architecture", fill=(255, 255, 255), font=f_title)
draw.text(
    (152, 92),
    "Next.js App Router (Vercel Hobby)  ·  Deterministic Engine  ·  Neon PostgreSQL Free  ·  Browser-Local Transformers.js",
    fill=(200, 194, 224),
    font=f_sub,
)


def box(x1, y1, x2, y2, title, lines, accent=VIOLET, fill=CARD, title_color=INK, badge=None):
    draw.rounded_rectangle([x1, y1, x2, y2], radius=22, fill=fill, outline=BORDER, width=3)
    draw.rounded_rectangle([x1, y1, x2, y1 + 10], radius=6, fill=accent)
    if badge:
        bw = max(120, len(badge) * 10 + 28)
        draw.rounded_rectangle([x2 - bw - 20, y1 + 22, x2 - 20, y1 + 52], radius=14, fill=VIOLET_SOFT if accent == VIOLET else TEAL_SOFT)
        draw.text((x2 - bw - 6, y1 + 28), badge, fill=accent, font=f_badge)
    draw.text((x1 + 28, y1 + 28), title, fill=title_color, font=f_h2)
    yy = y1 + 76
    for line in lines:
        draw.text((x1 + 28, yy), line, fill=MUTED, font=f_body)
        yy += 31


def arrow(x1, y1, x2, y2, label=None, color=VIOLET):
    draw.line([x1, y1, x2, y2], fill=color, width=5)
    # Arrow head pointing right or down
    if abs(x2 - x1) >= abs(y2 - y1):
        d = 14 if x2 > x1 else -14
        draw.polygon([(x2, y2), (x2 - d, y2 - 10), (x2 - d, y2 + 10)], fill=color)
        if label:
            mx = (x1 + x2) // 2 - len(label) * 4
            draw.rectangle([mx - 8, y1 - 30, mx + len(label) * 9 + 8, y1 - 4], fill=BG)
            draw.text((mx, y1 - 28), label, fill=INK, font=f_small)
    else:
        d = 14 if y2 > y1 else -14
        draw.polygon([(x2, y2), (x2 - 10, y2 - d), (x2 + 10, y2 - d)], fill=color)
        if label:
            draw.text((x1 + 14, (y1 + y2) // 2 - 10), label, fill=INK, font=f_small)


# Row 1: Client Layer & Local AI
box(
    64, 210, 620, 520,
    "Browser Client (Aurora UI)",
    [
        "• Next.js / React 19 + TypeScript (strict)",
        "• Persistent Midnight-Purple left sidebar",
        "• Overview, Analyzer, Cost Intelligence",
        "• Elasticity Lab, Scenarios, Compare",
        "• How We Decide + PDF Report (jsPDF)",
        "• Debounced, abortable POST /api/estimate",
        "• No silent local override of API errors",
    ],
    accent=VIOLET,
    badge="CLIENT",
)

box(
    64, 600, 620, 910,
    "CloudWise Copilot (On-Device)",
    [
        "• @huggingface/transformers (lazy load)",
        "• Model: Xenova/flan-t5-small",
        "• WebGPU preferred, WASM fallback",
        "• Zero paid inference APIs or credits",
        "• Explicit Deterministic Fallback label",
        "• User must approve fields before apply",
        "• Never overrides recommendation rules",
    ],
    accent=TEAL,
    badge="LOCAL AI",
)

# Column 2: Serverless API Layer (Vercel Hobby)
box(
    790, 210, 1410, 620,
    "Next.js Route Handlers (Vercel Hobby)",
    [
        "• POST /api/estimate (authoritative calc)",
        "• POST /api/optimize (mixed-plan + BE)",
        "• POST /api/ai/parse-workload (fallback)",
        "• GET / POST /api/scenarios (auth required)",
        "• GET / PATCH / DELETE /api/scenarios/:id",
        "• GET /api/scenarios/compare",
        "• POST /api/auth/register|login|logout",
        "• GET /health (roll_no, problem, SHA)",
        "• Zod validation + HTTP-only JWT cookies",
        "• Per-instance sliding-window rate limiter",
    ],
    accent=VIOLET,
    badge="SERVERLESS",
)

# Column 2 bottom: Deterministic Engine
box(
    790, 700, 1410, 1080,
    "Deterministic Engine (In-Memory)",
    [
        "• src/config/cloudwise-rates.ts (single truth)",
        "• Target utilization 70% · min 1 inst · 1h lag",
        "• IaaS Small/Med/Large + Reserved (40% off)",
        "• PaaS ₹6/hr (150 RPS, max +1 inst/hr)",
        "• SaaS ₹150/user/mo · On-Prem 36 mo amort.",
        "• Mixed-Plan Optimizer: zero-SLA optimal",
        "• Breached cheaper plans shown separately",
        "• Cash-flow Break-Even (48-mo horizon)",
    ],
    accent=AMBER,
    badge="CORE MATH",
)

# Column 3: Data & Governance
box(
    1580, 210, 2136, 620,
    "Neon PostgreSQL Free (DBaaS)",
    [
        "• Prisma ORM (parameterized queries)",
        "• Pooled DATABASE_URL (serverless safe)",
        "• Direct DIRECT_URL (migrations only)",
        "• Models: User, Scenario, Workload,",
        "  TrafficProfile, Recommendation,",
        "  CostEstimate, ScenarioShare, AuditLog",
        "• New scenarios default to PRIVATE",
        "• Owner-verified share tokens (144-bit)",
        "• No secrets or passwords in Git repo",
    ],
    accent=TEAL,
    badge="DATABASE",
)

box(
    1580, 700, 2136, 1080,
    "CI/CD & Security Governance",
    [
        "• GitHub Public Repo: cloudwise-platform",
        "• Account: jaibaranwal · Branch: main",
        "• GitHub Actions CI: lint, typecheck,",
        "  vitest (26+ tests), production build",
        "• Security headers (nosniff, DENY frame)",
        "• bcryptjs (cost 12) + jose HS256 JWT",
        "• /health fails loud (503) if prod SHA absent",
        "• ₹0 Free-tier stack · No paid APIs",
    ],
    accent=SIDEBAR,
    badge="DEVOPS",
)

# Connectors
arrow(620, 365, 790, 365, "HTTPS JSON")
arrow(342, 600, 342, 520, "JSON approval", TEAL)
arrow(1100, 620, 1100, 700, "In-process call", AMBER)
arrow(1410, 415, 1580, 415, "Prisma TLS Pool", TEAL)
arrow(1580, 890, 1410, 890, "CI / Build SHA", SIDEBAR)

# Footer bar
draw.rectangle([0, 1190, W, H], fill=(236, 234, 228))
draw.text(
    (64, 1218),
    "CloudWise Aurora Architecture Diagram  ·  Rate Card v1.0.0  ·  Generated from verified repository source code",
    fill=MUTED,
    font=f_small,
)
draw.text(
    (1680, 1218),
    "github.com/jaibaranwal/cloudwise-platform",
    fill=VIOLET,
    font=f_small,
)

png_path = OUT_DIR / "architecture.png"
pdf_path = OUT_DIR / "architecture.pdf"
img.save(png_path, format="PNG", optimize=True)
img.save(pdf_path, format="PDF", resolution=150.0)
print(f"Generated {png_path} ({png_path.stat().st_size} bytes)")
print(f"Generated {pdf_path} ({pdf_path.stat().st_size} bytes)")
