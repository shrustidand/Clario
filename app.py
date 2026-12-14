import csv
import html
import io
import json
import os
import re
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from typing import Any

import pandas as pd
import streamlit as st
from google import genai
from google.genai import types

APP_TITLE = "Performance Feedback Synthesizer by Prapti and Shrusti"

st.set_page_config(
    page_title=APP_TITLE,
    layout="wide",
    initial_sidebar_state="collapsed",
)

# ---------------------------------------------------------------------------
# Custom Executive Styling (Deep Navy #0F2540, Crisp Teal #0D9488, Neutral #F8FAFC)
# ---------------------------------------------------------------------------
st.markdown(
    """
    <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@600;700&display=swap');

    html, body, [class*="css"] {
        font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        color: #0F2540;
    }
    h1, h2, h3, h4 {
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif !important;
        color: #0F2540 !important;
    }
    .stApp {
        background-color: #F8FAFC;
    }
    .dpdp-banner {
        background-color: #0F2540;
        color: #E2E8F0;
        padding: 12px 18px;
        border-radius: 8px;
        font-size: 13px;
        line-height: 1.5;
        margin-bottom: 18px;
        border: 1px solid #173558;
    }
    .dpdp-banner strong {
        color: #FFFFFF;
    }
    .dpdp-status-draft {
        color: #FCD34D;
        font-weight: 600;
    }
    .dpdp-status-approved {
        color: #5EEAD4;
        font-weight: 600;
    }
    .exec-card {
        background: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 10px;
        padding: 18px 20px;
        margin-bottom: 14px;
    }
    .posh-card {
        background: #FEF2F2;
        border: 1px solid #FCA5A5;
        border-radius: 10px;
        padding: 18px 20px;
        margin-bottom: 16px;
        color: #7F1D1D;
    }
    .token-chip {
        font-family: 'IBM Plex Mono', monospace;
        font-size: 12px;
        background: rgba(13, 148, 136, 0.12);
        color: #0F766E;
        padding: 1px 5px;
        border-radius: 4px;
        font-weight: 500;
    }
    .evidence-box {
        background: #F8FAFC;
        border: 1px solid #E2E8F0;
        border-radius: 6px;
        padding: 10px 12px;
        font-size: 13px;
        color: #334155;
        margin-top: 6px;
    }
    .mono-meta {
        font-family: 'IBM Plex Mono', monospace;
        font-size: 12px;
        color: #0F766E;
    }
    div.stButton > button[kind="primary"] {
        background-color: #0F2540;
        border-color: #0F2540;
        color: #FFFFFF;
    }
    div.stButton > button[kind="primary"]:hover {
        background-color: #173558;
        border-color: #173558;
    }
    </style>
    """,
    unsafe_allow_html=True,
)


# ---------------------------------------------------------------------------
# Pre-Loaded Anonymized Indian Enterprise HR Test Cases
# ---------------------------------------------------------------------------
SAMPLE_CASES: dict[str, dict[str, Any]] = {
    "case1": {
        "label": "Case 1: Engineering Manager (Bengaluru SaaS, 650 employees)",
        "context": {
            "employee_name": "Rohan Deshmukh",
            "employee_id": "EMP-2041",
            "role_title": "Engineering Manager — Platform & Core APIs",
            "department": "Product Engineering",
            "company_context": "CloudScale Technologies (Bengaluru SaaS, 650 employees)",
            "review_cycle": "H2 FY 2025-26 Developmental 360",
        },
        "entries": [
            {
                "rater_name": "Rohan Deshmukh",
                "rater_group": "Self",
                "rating": 5,
                "comment": "Over the last two quarters I led the payment-gateway re-architecture with 99.97% uptime while mentoring 11 engineers. I believe I delegate architecture ownership well and give timely sprint feedback. Feel free to reach me at rohan.deshmukh@cloudscale.in for any architecture artifacts.",
            },
            {
                "rater_name": "Ananya Iyer",
                "rater_group": "Manager",
                "rating": 3,
                "comment": "Rohan is deeply reliable on system architecture and brings strong IIT Roorkee analytical rigor, especially compared to some Tier-3 grads on the floor. However, he is not aggressive enough in leadership meetings and comes across too soft when Product pushes late scope creep. Also, last week's Friday checkout outage really overshadowed the half-year—at age 36 and ₹48 LPA CTC, I expect sharper executive presence during executive escalations.",
            },
            {
                "rater_name": "Karthik Nair",
                "rater_group": "Peer",
                "rating": 4,
                "comment": "Working with Rohan on API contracts is smooth because he documents edge cases thoroughly and never plays blame games during cross-team triage. One area to strengthen: in weekly roadmap reviews he hesitates to push back on unrealistic launch dates until two days before freeze.",
            },
            {
                "rater_name": "Shruti Menon",
                "rater_group": "Peer",
                "rating": 4,
                "comment": "Rohan's technical depth saved our billing migration twice this quarter. He is generous with code-review guidance across squads, though he sometimes absorbs tactical tickets himself instead of letting his senior engineers represent Platform in cross-functional forums.",
            },
            {
                "rater_name": "Deepak Verma",
                "rater_group": "Peer",
                "rating": 3,
                "comment": "Honestly the Q4 checkout incident last Thursday left a big impression on our stakeholder call—it felt like Rohan froze while updating leadership. Earlier in the cycle his delivery was steady, so better incident-comms framing would help.",
            },
            {
                "rater_name": "Pradeep Kumar",
                "rater_group": "Direct Report",
                "rating": 3,
                "comment": "Rohan sir is very knowledgeable and technically sharp, though sometimes PR reviews and architecture sign-offs happen quite last minute on Friday evenings which makes releases stressful for the junior devs. Also if sir could share priorities earlier in the sprint it would help us plan better.",
            },
            {
                "rater_name": "Sneha Kulkarni",
                "rater_group": "Direct Report",
                "rating": 3,
                "comment": "Sir is genuinely supportive whenever we get stuck on complex debugging and never raises his voice even during P1 calls (he even shared his personal number +91 98450 22190 for weekend on-call backup). That said, our 1:1s often turn into status updates, and it would be slightly helpful if he gave clearer career-growth feedback before appraisal season.",
            },
            {
                "rater_name": "Arjun Mehta",
                "rater_group": "Direct Report",
                "rating": 2,
                "comment": "We learn a lot from Rohan sir's design walkthroughs, no doubt. Maybe a small suggestion—when requirements change mid-sprint, sir tends to jump in and rewrite our PRs himself at night rather than delegating the fix with clear acceptance criteria, which leaves us unsure about our ownership.",
            },
            {
                "rater_name": "Tanvi Joshi",
                "rater_group": "Direct Report",
                "rating": 3,
                "comment": "He protects the team from noisy escalations and explains architectural trade-offs patiently. I just wish design approvals didn't queue up with him as a single bottleneck—having two tech leads empowered to approve routine PRs would cut our wait time in half.",
            },
        ],
    },
    "case2": {
        "label": "Case 2: Regional Sales Lead (Pune/Mumbai Manufacturing-Tech, 1,200 employees)",
        "context": {
            "employee_name": "Meera Kulkarni",
            "employee_id": "EMP-1189",
            "role_title": "Regional Sales Lead — West Zone",
            "department": "Enterprise Commercial & Field Sales",
            "company_context": "InduTech Automation Systems (Pune/Mumbai Manufacturing-Tech, 1,200 employees)",
            "review_cycle": "H2 FY 2025-26 Developmental 360",
        },
        "entries": [
            {
                "rater_name": "Meera Kulkarni",
                "rater_group": "Self",
                "rating": 4,
                "comment": "Closed 108% of West Zone renewal targets and onboarded four Tier-A automotive OEM accounts in Pune and Aurangabad. I want to strengthen my CRM forecasting rhythm and collaborate earlier with Supply Chain on custom-tooling lead times. Contact: meera.k@indutech.co.in.",
            },
            {
                "rater_name": "Rajeshwari Deshpande",
                "rater_group": "Manager",
                "rating": 4,
                "comment": "Meera is one of our strongest relationship builders with industrial buyers and coaches junior reps patiently on discovery calls. Since returning from her 6-month maternity leave and recent thyroid treatment, she has stabilized key accounts remarkably well. At age 34 and a ₹36 LPA package, her next step is moving from deal-by-deal heroics to disciplined weekly CRM pipeline hygiene so Operations gets 6-week visibility.",
            },
            {
                "rater_name": "Gaurav Sharma",
                "rater_group": "Peer",
                "rating": 1,
                "comment": "Completely uncooperative and overly emotional during our Q3 allocation call—classic IIM Indore attitude where she thinks West Zone deserves priority over North. Honestly she cannot be trusted to collaborate across regions and slows down every cross-functional sign-off.",
            },
            {
                "rater_name": "Nikhil Rao",
                "rater_group": "Peer",
                "rating": 4,
                "comment": "Meera brings crisp technical context from OEM factory visits and shares customer objection notes openly with pre-sales. Her quote revisions occasionally arrive close to month-end cutoff, so syncing 5 days earlier with Solutions Engineering would reduce rework.",
            },
            {
                "rater_name": "Pooja Sawant",
                "rater_group": "Direct Report",
                "rating": 5,
                "comment": "Meera ma'am is very encouraging on client pitches and gives structured call debriefs that helped me close my first ₹1.2 Cr renewal. However, I need to flag an urgent safety issue: during our Pune dealer summit dinner, senior account director Vikram repeatedly made unwelcome personal remarks about junior female reps' attire and stood uncomfortably close despite being asked to stop—when I mentioned it informally, the issue was brushed aside as 'client-entertainment culture'.",
            },
            {
                "rater_name": "Amit Patil",
                "rater_group": "Direct Report",
                "rating": 4,
                "comment": "Ma'am is sharp on negotiation strategy and always backs the field team in front of procurement heads. Sometimes her CRM review comments come on Sunday night before Monday pipeline calls—having a fixed Thursday pipeline checkpoint would help us prep cleaner forecasts.",
            },
            {
                "rater_name": "Nandini Gokhale",
                "rater_group": "Direct Report",
                "rating": 4,
                "comment": "Meera ma'am takes real interest in our territory planning and connects us with senior application engineers when deals stall. If she delegates routine distributor follow-ups instead of jumping into every pricing email herself, she would have more bandwidth for strategic enterprise accounts.",
            },
        ],
    },
}


# ---------------------------------------------------------------------------
# Deterministic Pre-AI Privacy Shield & k-Anonymity (<3) Engine
# ---------------------------------------------------------------------------
EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
PHONE_RE = re.compile(r"(?:\+91[\s-]?)?(?:\b0)?[6-9]\d{4}[\s-]?\d{5}\b|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b")
COMP_RE = re.compile(
    r"(?:(?:₹|Rs\.?|INR)\s?\d[\d,]*(?:\.\d+)?\s?(?:LPA|lpa|lakhs?|lacs?|L|Cr|crores?|K|k|/month|per\s+month|CTC)?\b"
    r"|\b\d+(?:\.\d+)?\s?(?:LPA|lpa)\b"
    r"|\b(?:CTC|package|salary|compensation|bonus|increment)\s+(?:of\s+)?(?:₹|Rs\.?|INR)?\s?\d[\d,]*(?:\.\d+)?\s?(?:LPA|lpa|lakhs?|lacs?|L|K|k|Cr)?\b"
    r"|\b\d+(?:\.\d+)?L\s+(?:CTC|package|salary)\b)",
    re.IGNORECASE,
)
MEDICAL_RE = re.compile(
    r"(?:\b(?:\d+[- ]?(?:month|week|day)s?\s+)?(?:maternity|paternity|medical|sick|health|sabbatical|pregnancy)\s+(?:leave|break|absence|condition|treatment|issues?|visits?|complications?)\b"
    r"|\b(?:recent\s+|ongoing\s+|chronic\s+)?(?:thyroid|diabetes|diabetic|hypertension|depression|anxiety|chemo|chemotherapy|surgery|surgical|hospitali[sz](?:ed|ation)|miscarriage|pregnancy|back\s+pain|migraine|slip\s+disc|autoimmune)\s*(?:treatment|medication|condition|issues?|recovery|flare-?ups?|episodes?|visits?)?\b"
    r"|\b(?:doctor(?:'s)?|clinic|hospital)\s+(?:visits?|appointments?)\b)",
    re.IGNORECASE,
)
INSTITUTE_RE = re.compile(
    r"\b(?:IIT(?:[\s-](?:Bombay|Delhi|Madras|Kanpur|Kharagpur|Roorkee|Guwahati|Hyderabad|BHU|Indore))?"
    r"|IIM(?:[\s-](?:A|B|C|L|I|K|Ahmedabad|Bangalore|Calcutta|Lucknow|Indore|Kozhikode))?"
    r"|NIT(?:[\s-](?:Trichy|Surathkal|Warangal|Calicut|Rourkela|Allahabad))?"
    r"|BITS(?:[\s-]Pilani)?|IIIT(?:[\s-](?:Hyderabad|Bangalore|Allahabad))?|ISB|XLRI|FMS\s+Delhi|SPJIMR|DTU|NSIT|VIT|SRM"
    r"|Tier[-\s]?[123]\s*(?:college|institute|university|engineering\s+college|B-?school|grad(?:uate)?)?"
    r"|local\s+engineering\s+college|premier\s+institute)\b",
    re.IGNORECASE,
)
AGE_RE = re.compile(
    r"(?:\b(?:DOB|date\s+of\s+birth)\s*[:=-]?\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b"
    r"|\b(?:aged?|age)\s*[:=]?\s*\d{2}\b"
    r"|\b\d{2}\s*(?:years?\s+old|yrs?\s+old|y/o|yo)\b"
    r"|\bin\s+(?:his|her|their)\s+(?:early|mid|late)?\s*[2-6]0s\b"
    r"|\bborn\s+in\s+(?:19[5-9]\d|200\d)\b)",
    re.IGNORECASE,
)
EMP_ID_RE = re.compile(r"\b(?:EMP|EID|ID)[-#]?\d{3,6}\b", re.IGNORECASE)
PRONOUN_RE = re.compile(
    r"\b(?:he|she|him|her|his|hers|himself|herself|sir|ma['’]?am|madam|mr\.?|mrs\.?|ms\.)\b",
    re.IGNORECASE,
)
EXTRA_NAMES_RE = re.compile(
    r"\b(?:Vikram|Suresh|Ramesh|Neha|Kavita|Deepak|Rajesh|Amit|Sneha|Arjun|Pooja|Nikhil|Siddharth|Ananya|Karthik|Pradeep|Sunita|Manish|Divya|Rakesh|Swati|Gaurav|Shruti|Varun|Tanvi|Abhishek|Nandini)\b"
)

TOKEN_HIGHLIGHT_RE = re.compile(
    r"(\[(?:EMPLOYEE_01|SELF_01|MANAGER_\d+|PEER_[A-Z]+|REPORT_[A-Z]+|COMBINED_COLLEAGUES_[A-Z]+|COLLEAGUE_[A-Z]+|EMAIL_REDACTED|PHONE_REDACTED|THEY/THEM|AGE_REDACTED|INSTITUTE_REDACTED|MEDICAL_NOTE_REDACTED|COMP_REDACTED)\])"
)


def letter_suffix(idx: int) -> str:
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    if idx < 26:
        return letters[idx]
    return letters[(idx // 26) - 1] + letters[idx % 26]


def run_privacy_shield(context: dict[str, str], entries: list[dict[str, Any]]) -> dict[str, Any]:
    employee_token = "[EMPLOYEE_01]"
    redactions: list[dict[str, str]] = []
    category_counts: dict[str, int] = {}

    def record(rater_token: str, category: str, original: str, replacement: str) -> None:
        category_counts[category] = category_counts.get(category, 0) + 1
        redactions.append(
            {
                "Source Token": rater_token,
                "PII Category": category,
                "Original Snippet (Local Only)": original,
                "Transmitted Token": replacement,
            }
        )

    valid_groups = ("Self", "Manager", "Peer", "Direct Report")

    def _safe_group(val: Any) -> str:
        s = str(val or "").strip()
        if s in valid_groups:
            return s
        low = s.lower()
        if "self" in low:
            return "Self"
        if "manager" in low or "supervisor" in low:
            return "Manager"
        if "report" in low or "subordinate" in low or low == "dr":
            return "Direct Report"
        return "Peer"

    raw_counts = {"Self": 0, "Manager": 0, "Peer": 0, "Direct Report": 0}
    for e in entries:
        grp = _safe_group(e.get("rater_group"))
        raw_counts[grp] += 1

    peer_small = 0 < raw_counts["Peer"] < 3
    dr_small = 0 < raw_counts["Direct Report"] < 3
    k_anon_active = peer_small or dr_small
    combined_count = raw_counts["Peer"] + raw_counts["Direct Report"]
    k_anon_summary = None
    if k_anon_active:
        triggers = []
        if peer_small:
            triggers.append(f"Peer (n={raw_counts['Peer']})")
        if dr_small:
            triggers.append(f"Direct Report (n={raw_counts['Direct Report']})")
        k_anon_summary = (
            f"{' & '.join(triggers)} below k=3 threshold — pooled with Peer/Direct Report responses "
            f"into [COMBINED_COLLEAGUES] (n={combined_count}) to prevent rater de-anonymization."
        )

    group_counters = {
        "Self": 0,
        "Manager": 0,
        "Peer": 0,
        "Direct Report": 0,
        "Combined Colleagues": 0,
    }
    entry_meta = []
    rater_name_map: dict[str, str] = {}

    for e in entries:
        orig_grp = _safe_group(e.get("rater_group"))
        is_pooled = k_anon_active and orig_grp in ("Peer", "Direct Report")
        eff_grp = "Combined Colleagues" if is_pooled else orig_grp
        idx = group_counters.get(eff_grp, 0)
        group_counters[eff_grp] = idx + 1

        if eff_grp == "Self":
            token = "[SELF_01]"
        elif eff_grp == "Manager":
            token = f"[MANAGER_{idx + 1:02d}]"
        elif eff_grp == "Peer":
            token = f"[PEER_{letter_suffix(idx)}]"
        elif eff_grp == "Direct Report":
            token = f"[REPORT_{letter_suffix(idx)}]"
        else:
            token = f"[COMBINED_COLLEAGUES_{letter_suffix(idx)}]"

        entry_meta.append((token, eff_grp, is_pooled))
        rname = str(e.get("rater_name", "") or "").strip()
        if len(rname) >= 2:
            rater_name_map[rname.lower()] = token
            first = rname.split()[0]
            if len(first) >= 3:
                rater_name_map[first.lower()] = token

    emp_terms: list[str] = []
    ename = context.get("employee_name", "").strip()
    eid = context.get("employee_id", "").strip()
    if ename:
        emp_terms.append(ename)
        for p in ename.split():
            if len(p) >= 3 and p not in emp_terms:
                emp_terms.append(p)
        record("PROFILE", "Employee Name / ID", f"{ename} ({eid})" if eid else ename, employee_token)
    if eid:
        emp_terms.append(eid)
    emp_terms.sort(key=len, reverse=True)

    rater_terms = sorted(rater_name_map.items(), key=lambda kv: len(kv[0]), reverse=True)
    third_party_map: dict[str, str] = {}

    masked_entries: list[dict[str, Any]] = []
    for idx, e in enumerate(entries):
        token, eff_grp, is_pooled = entry_meta[idx]
        text = str(e.get("comment", "") or "")
        start_redactions = len(redactions)

        rname = str(e.get("rater_name", "") or "").strip()
        if rname and e.get("rater_group") != "Self":
            record(token, "Rater Name / ID", rname, token)

        def sub_rule(pattern: re.Pattern[str], cat: str, repl: str, src: str) -> str:
            def _repl(m: re.Match[str]) -> str:
                record(token, cat, m.group(0), repl)
                return repl

            return pattern.sub(_repl, src)

        # 1. Email & Phone first so name-containing emails redact atomically
        text = sub_rule(EMAIL_RE, "Email Address", "[EMAIL_REDACTED]", text)
        text = sub_rule(PHONE_RE, "Phone Number", "[PHONE_REDACTED]", text)

        # 2. Employee name / ID
        for term in emp_terms:
            rx = re.compile(rf"\b{re.escape(term)}\b", re.IGNORECASE)
            text = sub_rule(rx, "Employee Name / ID", employee_token, text)

        # 3. Rater names
        for term, rtok in rater_terms:
            if any(et.lower() == term for et in emp_terms):
                continue
            rx = re.compile(rf"\b{re.escape(term)}\b", re.IGNORECASE)
            text = sub_rule(rx, "Rater Name / ID", rtok, text)

        # 4. Structured PII rules
        text = sub_rule(COMP_RE, "Salary / CTC", "[COMP_REDACTED]", text)
        text = sub_rule(MEDICAL_RE, "Medical / Health / Leave", "[MEDICAL_NOTE_REDACTED]", text)
        text = sub_rule(INSTITUTE_RE, "Institute / College Brand", "[INSTITUTE_REDACTED]", text)
        text = sub_rule(AGE_RE, "Age / DOB", "[AGE_REDACTED]", text)
        text = sub_rule(EMP_ID_RE, "Employee Name / ID", employee_token, text)
        text = sub_rule(PRONOUN_RE, "Gender Pronoun / Honorific", "[THEY/THEM]", text)

        # 5. Third-party colleague names mentioned inside comments
        def _third_party(m: re.Match[str]) -> str:
            key = m.group(0).lower()
            if key not in third_party_map:
                third_party_map[key] = f"[COLLEAGUE_{letter_suffix(len(third_party_map))}]"
            tok = third_party_map[key]
            record(token, "Rater Name / ID", m.group(0), tok)
            return tok

        text = EXTRA_NAMES_RE.sub(_third_party, text)
        text = re.sub(r"\[EMPLOYEE_01\]\s+\[THEY/THEM\]", "[EMPLOYEE_01]", text)

        rating_val = e.get("rating")
        try:
            rating_int = int(rating_val) if rating_val is not None and str(rating_val).strip() != "" else None
            if rating_int is not None and not (1 <= rating_int <= 5):
                rating_int = None
        except (ValueError, TypeError):
            rating_int = None

        masked_entries.append(
            {
                "rater_token": token,
                "original_group": _safe_group(e.get("rater_group")),
                "effective_group": eff_grp,
                "k_anonymity_rolled_up": is_pooled,
                "rating": rating_int,
                "raw_comment": str(e.get("comment", "") or ""),
                "masked_comment": text,
                "redaction_count": len(redactions) - start_redactions,
            }
        )

    return {
        "employee_token": employee_token,
        "role_title": context.get("role_title") or "People Manager",
        "department": context.get("department") or "Operations",
        "company_context": context.get("company_context") or "Mid-Sized Indian Enterprise",
        "review_cycle": context.get("review_cycle") or "Developmental 360 Cycle",
        "masked_entries": masked_entries,
        "redactions": redactions,
        "category_counts": category_counts,
        "total_redactions": len(redactions),
        "k_anonymity_active": k_anon_active,
        "k_anonymity_summary": k_anon_summary,
        "group_counts_raw": raw_counts,
    }


def render_highlighted_tokens(text: str) -> str:
    escaped = html.escape(text)
    return TOKEN_HIGHLIGHT_RE.sub(r'<span class="token-chip">\1</span>', escaped)


def parse_csv_or_text(raw_text: str) -> list[dict[str, Any]]:
    def norm_group(val: str) -> str:
        low = val.strip().lower()
        if "self" in low:
            return "Self"
        if "manager" in low or "supervisor" in low:
            return "Manager"
        if "report" in low or "subordinate" in low or low == "dr":
            return "Direct Report"
        return "Peer"

    rows = list(csv.reader(io.StringIO(raw_text.strip())))
    if not rows:
        return []

    start_idx = 0
    g_col, r_col, c_col, n_col = 0, 1, 2, -1
    header_low = [re.sub(r"[^a-z0-9_]", "", c.lower()) for c in rows[0]]
    if any(h in ("rater_group", "ratergroup", "group", "comment", "feedback", "rating") for h in header_low):
        start_idx = 1
        for i, h in enumerate(header_low):
            if h in ("rater_group", "ratergroup", "group", "relationship"):
                g_col = i
            elif h in ("rating", "score"):
                r_col = i
            elif h in ("comment", "feedback", "text", "response"):
                c_col = i
            elif h in ("rater_name", "ratername", "name"):
                n_col = i

    parsed: list[dict[str, Any]] = []
    for cols in rows[start_idx:]:
        if not any(c.strip() for c in cols):
            continue
        if len(cols) == 1 and "|" in cols[0]:
            parts = [p.strip() for p in cols[0].split("|")]
            grp = norm_group(parts[0])
            rating = None
            comment = parts[-1]
            if len(parts) >= 3 and parts[1].isdigit() and 1 <= int(parts[1]) <= 5:
                rating = int(parts[1])
                comment = " | ".join(parts[2:])
            parsed.append({"rater_name": "", "rater_group": grp, "rating": rating, "comment": comment})
            continue

        grp = norm_group(cols[g_col] if g_col < len(cols) else "Peer")
        raw_r = cols[r_col].strip() if r_col < len(cols) else ""
        rating = int(raw_r) if raw_r.isdigit() and 1 <= int(raw_r) <= 5 else None
        comment = cols[c_col].strip() if c_col < len(cols) else (cols[1].strip() if len(cols) == 2 else "")
        rname = cols[n_col].strip() if 0 <= n_col < len(cols) else ""
        if comment:
            parsed.append({"rater_name": rname, "rater_group": grp, "rating": rating, "comment": comment})
    return parsed


def parse_csv_batches(raw_text: str) -> list[dict[str, Any]]:
    rows = list(csv.reader(io.StringIO(raw_text.strip())))
    if len(rows) < 2:
        return []
    header_low = [re.sub(r"[^a-z0-9_]", "", c.lower()) for c in rows[0]]
    en_col = next((i for i, h in enumerate(header_low) if h in ("employee_name", "employeename", "employee")), -1)
    eid_col = next((i for i, h in enumerate(header_low) if h in ("employee_id", "employeeid", "emp_id")), -1)
    if en_col == -1 and eid_col == -1:
        return []

    role_col = next((i for i, h in enumerate(header_low) if h in ("role_title", "roletitle", "designation")), -1)
    dept_col = next((i for i, h in enumerate(header_low) if h in ("department", "dept")), -1)
    comp_col = next((i for i, h in enumerate(header_low) if h in ("company_context", "companycontext", "company")), -1)
    g_col = next((i for i, h in enumerate(header_low) if h in ("rater_group", "ratergroup", "group")), -1)
    r_col = next((i for i, h in enumerate(header_low) if h in ("rating", "score")), -1)
    c_col = next((i for i, h in enumerate(header_low) if h in ("comment", "feedback", "text")), -1)
    n_col = next((i for i, h in enumerate(header_low) if h in ("rater_name", "ratername", "rater")), -1)

    def _norm_grp(val: str) -> str:
        low = val.strip().lower()
        if "self" in low:
            return "Self"
        if "manager" in low or "supervisor" in low:
            return "Manager"
        if "report" in low or "subordinate" in low or low == "dr":
            return "Direct Report"
        return "Peer"

    batches: dict[str, dict[str, Any]] = {}
    for cols in rows[1:]:
        if not any(c.strip() for c in cols):
            continue
        comment = cols[c_col].strip() if 0 <= c_col < len(cols) else ""
        if not comment:
            continue
        ename = cols[en_col].strip() if 0 <= en_col < len(cols) else ""
        eid = cols[eid_col].strip() if 0 <= eid_col < len(cols) else ""
        key = f"{eid.lower()}|{ename.lower()}"
        if key not in batches:
            batches[key] = {
                "employee_name": ename or eid or f"Employee {len(batches) + 1}",
                "employee_id": eid,
                "role_title": cols[role_col].strip() if 0 <= role_col < len(cols) else "",
                "department": cols[dept_col].strip() if 0 <= dept_col < len(cols) else "",
                "company_context": cols[comp_col].strip() if 0 <= comp_col < len(cols) else "",
                "review_cycle": "H2 FY26 Developmental 360",
                "entries": [],
            }
        raw_r = cols[r_col].strip() if 0 <= r_col < len(cols) else ""
        rating = int(raw_r) if raw_r.isdigit() and 1 <= int(raw_r) <= 5 else None
        batches[key]["entries"].append(
            {
                "rater_name": cols[n_col].strip() if 0 <= n_col < len(cols) else "",
                "rater_group": _norm_grp(cols[g_col] if 0 <= g_col < len(cols) else "Peer"),
                "rating": rating,
                "comment": comment,
            }
        )
    return list(batches.values())


# ---------------------------------------------------------------------------
# Gemini Structured Analysis Engine (Dynamic — Zero Hardcoded Outputs)
# ---------------------------------------------------------------------------
SYSTEM_INSTRUCTION = """You are a senior Organizational Development & HRBP specialist advising mid-sized Indian enterprises (300–2,000 employees).
Analyze strictly anonymized 360-degree feedback to build explainable coaching insights, bias/fairness audits, and practical 30-60-90 day development plans.

NON-NEGOTIABLE GUARDRAILS:
1. DEVELOPMENT ONLY: Never produce bell-curve rankings, appraisal grades, increment recommendations, promotion scores, termination advice, or PIP triggers.
2. TRACEABLE EVIDENCE: Every Consensus Strength, Blind Spot, and Divergence Gap MUST cite verbatim anonymized excerpts and exact rater tokens from the input.
3. RESPECT K-ANONYMITY: If raters are pooled under "Combined Colleagues", refer to them ONLY as "Combined Colleagues".
4. INDIAN WORKPLACE NUANCE: Detect culturally polite / hedged upward feedback (e.g., praising seniority first before softly mentioning last-minute reviews or micromanagement) and decode the underlying behavior constructively.
5. BIAS AUDIT: Flag Trait Label, Recency Bias, Single-Rater Outlier, Gendered/Subjective Framing, and Hedged Upward Feedback with a Neutral Behavior-Based Rewrite.
6. POSH / MISCONDUCT QUARANTINE: Isolate any harassment, unwelcome remarks about attire/boundaries, physical encroachment, workplace hostility, or brushed-off misconduct strictly inside `poshAlerts` and EXCLUDE it completely from strengths, blind spots, divergence gaps, IDP, and 1:1 coaching brief. Return [] if none found.
7. PRACTICAL 30-60-90 DAY IDP: Provide 2–3 concrete actions per horizon tailored to Indian mid-market realities (On-the-Job Stretch, Internal Mentoring, Micro-Learning, Peer Shadowing) with observable success checkpoints.
8. 1:1 COACHING BRIEF: Provide a warm opening script, 3 open-ended coaching questions with intent, constructive framing tips, and guardrails to avoid."""


def get_gemini_api_key() -> str | None:
    try:
        if "GEMINI_API_KEY" in st.secrets:
            val = str(st.secrets["GEMINI_API_KEY"]).strip()
            if val and val != "MY_GEMINI_API_KEY":
                return val
    except Exception:
        pass
    val = os.environ.get("GEMINI_API_KEY", "").strip()
    return val if val and val != "MY_GEMINI_API_KEY" else None


def get_gemini_model() -> str:
    try:
        if "GEMINI_MODEL" in st.secrets:
            return str(st.secrets["GEMINI_MODEL"]).strip()
    except Exception:
        pass
    return os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"


def get_groq_api_key() -> str | None:
    try:
        for key_name in ("GROQ_API_KEY", "groq_api_key"):
            if key_name in st.secrets:
                val = str(st.secrets[key_name]).strip()
                if val and val != "MY_GROQ_API_KEY":
                    return val
    except Exception:
        pass
    val = os.environ.get("GROQ_API_KEY", "").strip()
    return val if val and val != "MY_GROQ_API_KEY" else None


def get_groq_model() -> str:
    try:
        if "GROQ_MODEL" in st.secrets:
            val = str(st.secrets["GROQ_MODEL"]).strip()
            if val:
                return val
    except Exception:
        pass
    return os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile").strip() or "llama-3.3-70b-versatile"


def _parse_model_json(raw_text: str) -> dict[str, Any]:
    cleaned = re.sub(r"^```json\s*", "", raw_text, flags=re.IGNORECASE)
    cleaned = re.sub(r"^```\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned).strip()
    first_brace, last_brace = cleaned.find("{"), cleaned.rfind("}")
    if first_brace != -1 and last_brace > first_brace:
        cleaned = cleaned[first_brace : last_brace + 1]
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        cleaned_no_trailing = re.sub(r",\s*([}\]])", r"\1", cleaned)
        return json.loads(cleaned_no_trailing)


PREFERRED_GROQ_MODELS = (
    "openai/gpt-oss-120b",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "llama-3.3-70b-versatile",
    "qwen/qwen3-32b",
    "moonshotai/kimi-k2-instruct",
    "openai/gpt-oss-20b",
    "llama-3.1-8b-instant",
)
NON_CHAT_GROQ_RE = re.compile(
    r"whisper|tts|playai|orpheus|guard|safeguard|embed|moderation|audio|vision-preview",
    re.IGNORECASE,
)


def resolve_groq_models(groq_key: str) -> list[str]:
    configured = get_groq_model()
    available: list[str] = []
    try:
        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/models",
            headers={
                "Authorization": f"Bearer {groq_key}",
                "User-Agent": "PerformanceFeedbackSynthesizer/1.0",
            },
            method="GET",
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for item in data.get("data", []):
            mid = item.get("id", "")
            if mid and item.get("active", True) and not NON_CHAT_GROQ_RE.search(mid):
                available.append(mid)
    except Exception:
        pass

    if available:
        ordered: list[str] = []
        if configured in available:
            ordered.append(configured)
        for pref in PREFERRED_GROQ_MODELS:
            if pref in available and pref not in ordered:
                ordered.append(pref)
        for mid in available:
            if mid not in ordered:
                ordered.append(mid)
        return ordered[:6]

    fallback_list: list[str] = [configured]
    for pref in PREFERRED_GROQ_MODELS:
        if pref not in fallback_list:
            fallback_list.append(pref)
    return fallback_list


def call_groq_analysis(groq_key: str, prompt: str) -> tuple[dict[str, Any], str]:
    groq_models = resolve_groq_models(groq_key)
    last_err: Exception | None = None

    for model_name in groq_models:
        use_json_mode = True
        for attempt in range(2):
            try:
                payload_dict: dict[str, Any] = {
                    "model": model_name,
                    "messages": [
                        {"role": "system", "content": SYSTEM_INSTRUCTION},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.2,
                }
                if use_json_mode:
                    payload_dict["response_format"] = {"type": "json_object"}
                body = json.dumps(payload_dict).encode("utf-8")
                req = urllib.request.Request(
                    "https://api.groq.com/openai/v1/chat/completions",
                    data=body,
                    headers={
                        "Authorization": f"Bearer {groq_key}",
                        "Content-Type": "application/json",
                        "User-Agent": "PerformanceFeedbackSynthesizer/1.0",
                    },
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=30) as resp:
                    resp_data = json.loads(resp.read().decode("utf-8"))
                raw_text = (
                    resp_data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                    .strip()
                )
                if not raw_text:
                    raise RuntimeError(f"Empty response from Groq ({model_name})")
                return _parse_model_json(raw_text), f"Groq ({model_name})"
            except urllib.error.HTTPError as exc:
                err_body = exc.read().decode("utf-8", errors="ignore")[:240]
                last_err = RuntimeError(f"Groq HTTP {exc.code}: {err_body}")
                low = err_body.lower()
                if exc.code in (401, 403):
                    raise last_err
                if exc.code == 404 or "model_not_found" in low or "decommissioned" in low or "does not exist" in low:
                    break
                if exc.code == 400 and use_json_mode and ("response_format" in low or "json" in low):
                    use_json_mode = False
                    continue
                if exc.code not in (429, 500, 502, 503, 504):
                    break
                if attempt < 1:
                    time.sleep(0.9)
            except Exception as exc:
                last_err = exc
                if attempt < 1:
                    time.sleep(0.9)
    raise RuntimeError(f"Groq fallback failed: {last_err}")


def call_gemini_analysis(privacy_result: dict[str, Any]) -> dict[str, Any]:
    gemini_key = get_gemini_api_key()
    groq_key = get_groq_api_key()
    if not gemini_key and not groq_key:
        raise RuntimeError(
            "No AI API key configured. In Streamlit Community Cloud, add GEMINI_API_KEY and/or GROQ_API_KEY in App Settings → Secrets."
        )

    payload = {
        "subject": privacy_result["employee_token"],
        "roleTitle": privacy_result["role_title"],
        "department": privacy_result["department"],
        "companyContext": privacy_result["company_context"],
        "reviewCycle": privacy_result["review_cycle"],
        "kAnonymityActive": privacy_result["k_anonymity_active"],
        "kAnonymitySummary": privacy_result["k_anonymity_summary"],
        "feedbackEntries": [
            {
                "raterToken": m["rater_token"],
                "effectiveGroup": m["effective_group"],
                "rating": m["rating"],
                "comment": m["masked_comment"],
            }
            for m in privacy_result["masked_entries"]
            if m["masked_comment"].strip()
        ],
    }

    prompt = f"""Analyze the following anonymized 360-degree feedback payload and return strictly valid JSON matching this exact structure:
{{
  "executiveSummary": "2-3 sentence coaching summary",
  "metrics": {{
    "objectivityScore": 0,
    "objectivityRationale": "1 sentence explanation",
    "raterAlignmentIndex": 0,
    "alignmentLabel": "short alignment description",
    "hedgedFeedbackCount": 0,
    "biasFlagsCount": 0,
    "poshAlertCount": 0
  }},
  "consensusStrengths": [
    {{
      "id": "str-1",
      "theme": "Theme title",
      "summary": "Behavioral summary",
      "raterGroups": ["Peer", "Direct Report"],
      "raterCount": 3,
      "evidenceQuotes": [{{"raterToken": "[PEER_A]", "raterGroup": "Peer", "quote": "verbatim masked excerpt"}}]
    }}
  ],
  "blindSpots": [
    {{
      "id": "bs-1",
      "theme": "Blind spot title",
      "summary": "Behavioral summary",
      "selfVsOthersNote": "Perception gap explanation",
      "raterGroups": ["Direct Report"],
      "raterCount": 3,
      "evidenceQuotes": [{{"raterToken": "[REPORT_A]", "raterGroup": "Direct Report", "quote": "verbatim masked excerpt"}}]
    }}
  ],
  "divergenceGaps": [
    {{
      "id": "gap-1",
      "comparisonLabel": "Self vs. Direct Reports",
      "dimension": "Delegation & Review Cadence",
      "groupAPerspective": "Perspective A",
      "groupBPerspective": "Perspective B",
      "coachingImplication": "Coaching implication"
    }}
  ],
  "biasAudit": [
    {{
      "id": "bias-1",
      "raterToken": "[MANAGER_01]",
      "raterGroup": "Manager",
      "biasType": "Trait Label | Recency Bias | Single-Rater Outlier | Gendered/Subjective Framing | Hedged Upward Feedback",
      "severity": "High | Medium | Low",
      "originalExcerpt": "verbatim masked excerpt",
      "explanation": "Why flagged",
      "neutralRewrite": "Objective behavior-based rewrite"
    }}
  ],
  "poshAlerts": [
    {{
      "id": "posh-1",
      "raterToken": "[COMBINED_COLLEAGUES_C]",
      "category": "POSH / Workplace Hostility Disclosure",
      "severity": "Critical | High",
      "redactedExcerpt": "verbatim masked excerpt",
      "rationale": "Why quarantined",
      "recommendedHrAction": "Immediate confidential HR / IC routing step"
    }}
  ],
  "idpPlan": {{
    "focusGoal": "Overarching 90-day developmental goal",
    "days30": [{{"id": "d30-1", "actionTitle": "...", "description": "...", "modality": "On-the-Job Stretch | Internal Mentoring | Micro-Learning | Peer Shadowing", "owner": "...", "successCheckpoint": "..."}}],
    "days60": [{{"id": "d60-1", "actionTitle": "...", "description": "...", "modality": "...", "owner": "...", "successCheckpoint": "..."}}],
    "days90": [{{"id": "d90-1", "actionTitle": "...", "description": "...", "modality": "...", "owner": "...", "successCheckpoint": "..."}}]
  }},
  "coachingBrief": {{
    "openingScript": "Warm opening script for manager 1:1",
    "coachingQuestions": [{{"id": "q1", "question": "...", "intent": "..."}}],
    "constructiveFramingTips": ["tip 1", "tip 2", "tip 3"],
    "thingsToAvoid": ["avoid 1", "avoid 2"]
  }}
}}

Keep every description concise (1-2 crisp sentences max), verbatim quotes under 25 words, and include 2 concrete actions per IDP horizon (days30, days60, days90) so the JSON stays compact and strictly valid.

ANONYMIZED INPUT PAYLOAD:
{json.dumps(payload, indent=2)}"""

    last_err: Exception | None = None
    parsed: dict[str, Any] | None = None
    provider_used = ""

    if gemini_key:
        client = genai.Client(api_key=gemini_key)
        primary_model = get_gemini_model()
        # If Groq fallback is configured, fail over promptly after 2 fast Gemini attempts instead of blocking for 60s+
        if groq_key:
            candidate_plan: list[tuple[str, int]] = [(primary_model, 2)]
            if primary_model != "gemini-3.5-flash-lite":
                candidate_plan.append(("gemini-3.5-flash-lite", 1))
        else:
            candidate_plan = [(primary_model, 4 if primary_model == "gemini-3.5-flash-lite" else 2)]
            for fb, retries in (("gemini-3.5-flash-lite", 4), ("gemini-4-hydrogen", 1)):
                if all(m != fb for m, _ in candidate_plan):
                    candidate_plan.append((fb, retries))

        for model_name, max_attempts in candidate_plan:
            for attempt in range(max_attempts):
                try:
                    cfg_kwargs: dict[str, Any] = {
                        "system_instruction": SYSTEM_INSTRUCTION,
                        "response_mime_type": "application/json",
                    }
                    if model_name == "gemini-4-hydrogen" and hasattr(types, "ThinkingConfig"):
                        try:
                            cfg_kwargs["thinking_config"] = types.ThinkingConfig(thinking_level="LOW")
                        except Exception:
                            pass

                    response = client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=types.GenerateContentConfig(**cfg_kwargs),
                    )
                    raw_text = (response.text or "").strip()
                    if not raw_text:
                        raise RuntimeError(f"Empty response from {model_name}")
                    parsed = _parse_model_json(raw_text)
                    provider_used = f"Gemini ({model_name})"
                    break
                except Exception as exc:
                    last_err = exc
                    msg = str(exc).upper()
                    transient = isinstance(exc, json.JSONDecodeError) or any(
                        tok in msg
                        for tok in ("503", "UNAVAILABLE", "HIGH DEMAND", "OVERLOADED", "429", "RESOURCE_EXHAUSTED", "500", "502", "504", "TIMEOUT")
                    )
                    if not transient:
                        break
                    if attempt < max_attempts - 1:
                        time.sleep(1.2 * (attempt + 1))
            if parsed is not None:
                break

    if parsed is None and groq_key:
        parsed, groq_label = call_groq_analysis(groq_key, prompt)
        provider_used = f"{groq_label} — Auto-Fallback" if gemini_key else groq_label

    if parsed is None:
        raise RuntimeError(
            f"Gemini is temporarily unavailable and no Groq fallback succeeded. Please wait 15 seconds and retry. Details: {last_err}"
        )

    return normalize_analysis_payload(parsed, provider_used)


def _safe_int(val: Any, default: int = 0, lo: int | None = None, hi: int | None = None) -> int:
    try:
        if isinstance(val, str):
            m = re.search(r"-?\d+", val)
            num = int(m.group(0)) if m else default
        else:
            num = int(round(float(val)))
    except Exception:
        num = default
    if lo is not None:
        num = max(lo, num)
    if hi is not None:
        num = min(hi, num)
    return num


def _norm_quotes(raw_list: Any) -> list[dict[str, str]]:
    if not isinstance(raw_list, list):
        return []
    out: list[dict[str, str]] = []
    for item in raw_list:
        if isinstance(item, dict):
            quote_text = str(item.get("quote") or item.get("excerpt") or item.get("text") or "").strip()
            if quote_text:
                out.append(
                    {
                        "raterToken": str(item.get("raterToken") or item.get("rater_token") or "[RATER]"),
                        "raterGroup": str(item.get("raterGroup") or item.get("rater_group") or "Rater"),
                        "quote": quote_text,
                    }
                )
        elif isinstance(item, str) and item.strip():
            out.append({"raterToken": "[RATER]", "raterGroup": "Rater", "quote": item.strip()})
    return out


def _norm_actions(raw_list: Any, prefix: str) -> list[dict[str, str]]:
    if not isinstance(raw_list, list):
        return []
    valid_modalities = ("On-the-Job Stretch", "Internal Mentoring", "Micro-Learning", "Peer Shadowing")
    out: list[dict[str, str]] = []
    for i, item in enumerate(raw_list):
        if isinstance(item, dict):
            mod = str(item.get("modality") or "On-the-Job Stretch")
            if mod not in valid_modalities:
                mod = "On-the-Job Stretch"
            out.append(
                {
                    "id": str(item.get("id") or f"{prefix}-{i + 1}"),
                    "actionTitle": str(item.get("actionTitle") or item.get("title") or item.get("action") or f"Action {i + 1}"),
                    "description": str(item.get("description") or item.get("details") or ""),
                    "modality": mod,
                    "owner": str(item.get("owner") or "Employee + Manager"),
                    "successCheckpoint": str(item.get("successCheckpoint") or item.get("checkpoint") or item.get("metric") or ""),
                }
            )
        elif isinstance(item, str) and item.strip():
            out.append(
                {
                    "id": f"{prefix}-{i + 1}",
                    "actionTitle": f"Development Action {i + 1}",
                    "description": item.strip(),
                    "modality": "On-the-Job Stretch",
                    "owner": "Employee + Manager",
                    "successCheckpoint": "Reviewed in bi-weekly manager 1:1.",
                }
            )
    return out


def normalize_analysis_payload(parsed: Any, provider_used: str = "AI Engine") -> dict[str, Any]:
    if not isinstance(parsed, dict):
        parsed = {}

    strengths = []
    for i, s in enumerate(parsed.get("consensusStrengths") if isinstance(parsed.get("consensusStrengths"), list) else []):
        if isinstance(s, dict):
            r_groups = s.get("raterGroups")
            strengths.append(
                {
                    "id": str(s.get("id") or f"str-{i + 1}"),
                    "theme": str(s.get("theme") or s.get("title") or f"Strength {i + 1}"),
                    "summary": str(s.get("summary") or s.get("description") or ""),
                    "raterGroups": [str(g) for g in r_groups] if isinstance(r_groups, list) else [],
                    "raterCount": _safe_int(s.get("raterCount"), 1, 1, 100),
                    "evidenceQuotes": _norm_quotes(s.get("evidenceQuotes")),
                }
            )

    blind_spots = []
    for i, b in enumerate(parsed.get("blindSpots") if isinstance(parsed.get("blindSpots"), list) else []):
        if isinstance(b, dict):
            r_groups = b.get("raterGroups")
            blind_spots.append(
                {
                    "id": str(b.get("id") or f"bs-{i + 1}"),
                    "theme": str(b.get("theme") or b.get("title") or f"Blind Spot {i + 1}"),
                    "summary": str(b.get("summary") or b.get("description") or ""),
                    "selfVsOthersNote": str(b.get("selfVsOthersNote") or b.get("perceptionGap") or ""),
                    "raterGroups": [str(g) for g in r_groups] if isinstance(r_groups, list) else [],
                    "raterCount": _safe_int(b.get("raterCount"), 1, 1, 100),
                    "evidenceQuotes": _norm_quotes(b.get("evidenceQuotes")),
                }
            )

    div_gaps = []
    for i, g in enumerate(parsed.get("divergenceGaps") if isinstance(parsed.get("divergenceGaps"), list) else []):
        if isinstance(g, dict):
            div_gaps.append(
                {
                    "id": str(g.get("id") or f"gap-{i + 1}"),
                    "comparisonLabel": str(g.get("comparisonLabel") or g.get("comparison") or "Cross-Rater Gap"),
                    "dimension": str(g.get("dimension") or g.get("theme") or f"Dimension {i + 1}"),
                    "groupAPerspective": str(g.get("groupAPerspective") or g.get("perspectiveA") or ""),
                    "groupBPerspective": str(g.get("groupBPerspective") or g.get("perspectiveB") or ""),
                    "coachingImplication": str(g.get("coachingImplication") or g.get("implication") or ""),
                    "evidenceQuotes": _norm_quotes(g.get("evidenceQuotes")),
                }
            )

    bias_audit = []
    seen_bias_ids: set[str] = set()
    for i, b in enumerate(parsed.get("biasAudit") if isinstance(parsed.get("biasAudit"), list) else []):
        if isinstance(b, dict):
            bid = str(b.get("id") or f"bias-{i + 1}")
            if bid in seen_bias_ids:
                bid = f"{bid}-{i + 1}"
            seen_bias_ids.add(bid)
            sev = str(b.get("severity") or "Medium")
            if sev not in ("High", "Medium", "Low"):
                sev = "Medium"
            bias_audit.append(
                {
                    "id": bid,
                    "raterToken": str(b.get("raterToken") or "[RATER]"),
                    "raterGroup": str(b.get("raterGroup") or "Peer"),
                    "biasType": str(b.get("biasType") or "Trait Label"),
                    "severity": sev,
                    "originalExcerpt": str(b.get("originalExcerpt") or b.get("excerpt") or ""),
                    "explanation": str(b.get("explanation") or b.get("rationale") or ""),
                    "neutralRewrite": str(b.get("neutralRewrite") or b.get("rewrite") or ""),
                }
            )

    posh_alerts = []
    for i, p in enumerate(parsed.get("poshAlerts") if isinstance(parsed.get("poshAlerts"), list) else []):
        if isinstance(p, dict):
            sev = "Critical" if str(p.get("severity") or "") == "Critical" else "High"
            posh_alerts.append(
                {
                    "id": str(p.get("id") or f"posh-{i + 1}"),
                    "raterToken": str(p.get("raterToken") or "[RATER]"),
                    "category": str(p.get("category") or "POSH / Workplace Misconduct Disclosure"),
                    "severity": sev,
                    "redactedExcerpt": str(p.get("redactedExcerpt") or p.get("excerpt") or ""),
                    "rationale": str(p.get("rationale") or ""),
                    "recommendedHrAction": str(
                        p.get("recommendedHrAction")
                        or "Route confidentially to HR / Internal Committee (IC) and exclude from employee coaching plan."
                    ),
                }
            )

    raw_idp = parsed.get("idpPlan") if isinstance(parsed.get("idpPlan"), dict) else {}
    raw_brief = parsed.get("coachingBrief") if isinstance(parsed.get("coachingBrief"), dict) else {}
    raw_metrics = parsed.get("metrics") if isinstance(parsed.get("metrics"), dict) else {}

    questions = []
    for i, q in enumerate(raw_brief.get("coachingQuestions") if isinstance(raw_brief.get("coachingQuestions"), list) else []):
        if isinstance(q, dict):
            questions.append(
                {
                    "id": str(q.get("id") or f"q-{i + 1}"),
                    "question": str(q.get("question") or ""),
                    "intent": str(q.get("intent") or "Explore observable behaviors constructively."),
                }
            )
        elif isinstance(q, str) and q.strip():
            questions.append(
                {
                    "id": f"q-{i + 1}",
                    "question": q.strip(),
                    "intent": "Explore observable behaviors constructively.",
                }
            )

    tips = raw_brief.get("constructiveFramingTips")
    avoids = raw_brief.get("thingsToAvoid")

    return {
        "_providerUsed": str(parsed.get("_providerUsed") or provider_used),
        "generatedAt": str(parsed.get("generatedAt") or datetime.now(timezone.utc).isoformat()),
        "executiveSummary": str(parsed.get("executiveSummary") or ""),
        "metrics": {
            "objectivityScore": _safe_int(raw_metrics.get("objectivityScore"), 70, 0, 100),
            "objectivityRationale": str(raw_metrics.get("objectivityRationale") or ""),
            "raterAlignmentIndex": _safe_int(raw_metrics.get("raterAlignmentIndex"), 70, 0, 100),
            "alignmentLabel": str(raw_metrics.get("alignmentLabel") or "Moderate Alignment"),
            "hedgedFeedbackCount": _safe_int(raw_metrics.get("hedgedFeedbackCount"), 0, 0, 100),
            "biasFlagsCount": len(bias_audit),
            "poshAlertCount": len(posh_alerts),
        },
        "consensusStrengths": strengths,
        "blindSpots": blind_spots,
        "divergenceGaps": div_gaps,
        "biasAudit": bias_audit,
        "poshAlerts": posh_alerts,
        "idpPlan": {
            "focusGoal": str(raw_idp.get("focusGoal") or ""),
            "days30": _norm_actions(raw_idp.get("days30"), "d30"),
            "days60": _norm_actions(raw_idp.get("days60"), "d60"),
            "days90": _norm_actions(raw_idp.get("days90"), "d90"),
        },
        "coachingBrief": {
            "openingScript": str(raw_brief.get("openingScript") or ""),
            "coachingQuestions": questions,
            "constructiveFramingTips": [str(t) for t in tips] if isinstance(tips, list) else [],
            "thingsToAvoid": [str(a) for a in avoids] if isinstance(avoids, list) else [],
        },
    }


# ---------------------------------------------------------------------------
# Session State Initialization
# ---------------------------------------------------------------------------
def add_audit_log(stage: str, actor: str, action: str, detail: str) -> None:
    st.session_state.audit_log.insert(
        0,
        {
            "Timestamp (UTC)": datetime.now(timezone.utc).strftime("%d %b %Y, %H:%M:%S UTC"),
            "Stage": stage,
            "Actor": actor,
            "Action": action,
            "Detail": detail,
        },
    )


def load_sample(case_key: str) -> None:
    case = SAMPLE_CASES[case_key]
    st.session_state.active_case = case_key
    st.session_state.context = dict(case["context"])
    st.session_state.entries = [dict(r) for r in case["entries"]]
    st.session_state.analysis = None
    st.session_state.bias_decisions = {}
    st.session_state.sign_off = {
        "approved": False,
        "reviewer_name": "",
        "reviewer_designation": "",
        "posh_confirmed": False,
        "advisory_confirmed": False,
        "signed_at": None,
    }
    add_audit_log("Input", "HRBP Session", "Loaded Sample Case", case["label"])


if "initialized" not in st.session_state:
    st.session_state.initialized = True
    st.session_state.audit_log = []
    load_sample("case1")


# Compute live Privacy Shield result
privacy_result = run_privacy_shield(st.session_state.context, st.session_state.entries)
if st.session_state.analysis is not None:
    st.session_state.analysis = normalize_analysis_payload(st.session_state.analysis)
analysis = st.session_state.analysis
sign_off = st.session_state.sign_off


# ---------------------------------------------------------------------------
# Top Brand Header & DPDP Act (2023) Advisory Banner
# ---------------------------------------------------------------------------
st.markdown(f"### {APP_TITLE}")

if sign_off["approved"]:
    status_html = (
        f'<span class="dpdp-status-approved">HRBP Approved &amp; Signed Off · '
        f'{html.escape(sign_off["reviewer_name"])}</span>'
    )
elif analysis is not None:
    status_html = '<span class="dpdp-status-draft">AI Advisory Draft — Pending HRBP Review</span>'
else:
    status_html = "<span>Pre-AI Privacy Shield Active · Zero Raw PII Transmitted</span>"

st.markdown(
    f"""
    <div class="dpdp-banner">
      <strong>DPDP Act (2023) Advisory:</strong> Outputs are strictly for developmental coaching
      and 30-60-90 day growth planning—never automated performance ratings, increments, bell-curve
      rankings, or PIP triggers. &nbsp;|&nbsp; {status_html}
    </div>
    """,
    unsafe_allow_html=True,
)


# ---------------------------------------------------------------------------
# 4-Step Human-in-the-Loop Workflow Tabs
# ---------------------------------------------------------------------------
tab1, tab2, tab3, tab4 = st.tabs(
    [
        "1. Feedback Input & Privacy Shield",
        "2. Synthesis & Bias Audit",
        "3. 30-60-90 Day IDP & 1:1 Brief",
        "4. HRBP Sign-Off & Audit Log",
    ]
)


# ===========================================================================
# TAB 1: FEEDBACK INPUT & PRE-AI PRIVACY SHIELD
# ===========================================================================
with tab1:
    st.subheader("Pre-Loaded Anonymized Indian HR Test Cases")
    c1, c2 = st.columns(2)
    with c1:
        if st.button("Load Sample Case 1 · Engineering Manager (Bengaluru SaaS)", use_container_width=True):
            load_sample("case1")
            st.rerun()
    with c2:
        if st.button("Load Sample Case 2 · Regional Sales Lead (Pune/Mumbai + POSH & k<3)", use_container_width=True):
            load_sample("case2")
            st.rerun()

    st.markdown("#### Employee Role & Review Context")
    ctx = st.session_state.context
    r1c1, r1c2, r1c3 = st.columns(3)
    ctx["employee_name"] = r1c1.text_input("Employee Name (Scrubbed Locally)", value=ctx["employee_name"])
    ctx["employee_id"] = r1c2.text_input("Employee ID (Scrubbed Locally)", value=ctx["employee_id"])
    ctx["role_title"] = r1c3.text_input("Role Title", value=ctx["role_title"])

    r2c1, r2c2, r2c3 = st.columns(3)
    ctx["department"] = r2c1.text_input("Department", value=ctx["department"])
    ctx["company_context"] = r2c2.text_input("Enterprise Context", value=ctx["company_context"])
    ctx["review_cycle"] = r2c3.text_input("Review Cycle", value=ctx["review_cycle"])

    with st.expander("CSV Upload & Raw Text Paste Import (Single or Multi-Employee CSV)"):
        sample_csv_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public", "sample_360_multi_employee_test.csv")
        if os.path.exists(sample_csv_path):
            with open(sample_csv_path, "rb") as _f:
                st.download_button(
                    "Download 5-Employee Test CSV (45 Raters)",
                    data=_f.read(),
                    file_name="sample_360_multi_employee_test.csv",
                    mime="text/csv",
                )

        uploaded = st.file_uploader("Upload CSV file", type=["csv", "txt"])
        if uploaded is not None:
            raw_csv_text = uploaded.getvalue().decode("utf-8", errors="ignore")
            batches = parse_csv_batches(raw_csv_text)
            if batches:
                st.session_state.uploaded_batches = batches
                selected_idx = st.selectbox(
                    f"Select Employee from {uploaded.name} ({len(batches)} employees detected)",
                    options=list(range(len(batches))),
                    format_func=lambda i: f"{batches[i]['employee_name']} — {batches[i]['role_title']} ({len(batches[i]['entries'])} raters)",
                )
                if st.button(f"Load {batches[selected_idx]['employee_name']} ({len(batches[selected_idx]['entries'])} raters)", type="primary"):
                    chosen = batches[selected_idx]
                    st.session_state.context = {
                        "employee_name": chosen["employee_name"],
                        "employee_id": chosen["employee_id"] or st.session_state.context["employee_id"],
                        "role_title": chosen["role_title"] or st.session_state.context["role_title"],
                        "department": chosen["department"] or st.session_state.context["department"],
                        "company_context": chosen["company_context"] or st.session_state.context["company_context"],
                        "review_cycle": chosen["review_cycle"],
                    }
                    st.session_state.entries = chosen["entries"]
                    st.session_state.analysis = None
                    add_audit_log("Input", "HRBP Session", "Multi-Employee CSV Import", f"Loaded {chosen['employee_name']} ({len(chosen['entries'])} rows) from {uploaded.name}")
                    st.rerun()
            else:
                parsed = parse_csv_or_text(raw_csv_text)
                if parsed and st.button(f"Import {len(parsed)} rows from {uploaded.name}", type="primary"):
                    st.session_state.entries = parsed
                    st.session_state.analysis = None
                    add_audit_log("Input", "HRBP Session", "CSV Import", f"Loaded {len(parsed)} rows from {uploaded.name}")
                    st.rerun()

        pasted = st.text_area(
            "Or paste CSV / pipe-separated lines",
            placeholder='rater_group,rating,comment\nManager,4,"Strong ownership; can delegate PR reviews earlier."',
            height=110,
        )
        if st.button("Parse & Load Pasted Rows") and pasted.strip():
            parsed = parse_csv_or_text(pasted)
            if parsed:
                st.session_state.entries = parsed
                st.session_state.analysis = None
                add_audit_log("Input", "HRBP Session", "Raw Paste Import", f"Loaded {len(parsed)} rows via paste")
                st.rerun()
            else:
                st.warning("Could not parse valid rows. Use columns: rater_group, rating, comment.")

    st.markdown("#### Interactive Rater Feedback Table (Add, Edit, or Remove Rows)")
    df_entries = pd.DataFrame(
        st.session_state.entries,
        columns=["rater_name", "rater_group", "rating", "comment"],
    )
    edited_df = st.data_editor(
        df_entries,
        num_rows="dynamic",
        use_container_width=True,
        column_config={
            "rater_name": st.column_config.TextColumn("Rater Name (Scrubbed)", width="small"),
            "rater_group": st.column_config.SelectboxColumn(
                "Rater Group", options=["Self", "Manager", "Peer", "Direct Report"], required=True, width="small"
            ),
            "rating": st.column_config.NumberColumn("Rating (1–5)", min_value=1, max_value=5, step=1, width="small"),
            "comment": st.column_config.TextColumn("Open-Text Feedback Comment", width="large"),
        },
        key="feedback_editor",
    )
    cleaned_entries: list[dict[str, Any]] = []
    for row in edited_df.to_dict(orient="records"):
        raw_rating = row.get("rating")
        try:
            rating_val = int(raw_rating) if raw_rating is not None and not pd.isna(raw_rating) and str(raw_rating).strip() != "" else None
        except Exception:
            rating_val = None
        raw_grp = row.get("rater_group")
        grp_val = str(raw_grp).strip() if raw_grp is not None and not pd.isna(raw_grp) and str(raw_grp).strip() else "Peer"
        raw_name = row.get("rater_name")
        name_val = str(raw_name).strip() if raw_name is not None and not pd.isna(raw_name) else ""
        raw_cmt = row.get("comment")
        cmt_val = str(raw_cmt) if raw_cmt is not None and not pd.isna(raw_cmt) else ""
        cleaned_entries.append(
            {
                "rater_name": name_val,
                "rater_group": grp_val,
                "rating": rating_val,
                "comment": cmt_val,
            }
        )
    st.session_state.entries = cleaned_entries
    privacy_result = run_privacy_shield(st.session_state.context, st.session_state.entries)

    st.divider()
    st.subheader("Pre-AI Privacy Shield & PII Masking Preview")
    k_label = "k-Anonymity (<3) rollup active" if privacy_result["k_anonymity_active"] else "k-Anonymity (<3) satisfied"
    st.markdown(
        f"**{privacy_result['total_redactions']} PII items redacted** · {k_label} · "
        f"**Only the Masked AI Payload is ever transmitted to Gemini**"
    )

    if privacy_result["category_counts"]:
        summary_parts = [f"{cat}: **{cnt}**" for cat, cnt in privacy_result["category_counts"].items()]
        st.caption("Redaction breakdown — " + " · ".join(summary_parts))

    if privacy_result["k_anonymity_summary"]:
        st.warning(f"Small-Group k-Anonymity Guard Active: {privacy_result['k_anonymity_summary']}")

    preview_mode = st.radio(
        "PII Masking Preview Toggle",
        options=["Side-by-Side Diff (Raw vs. Masked AI Payload)", "Masked AI Payload Only", "Raw Input Only"],
        horizontal=True,
    )

    for m in privacy_result["masked_entries"]:
        header_line = (
            f"<span class='mono-meta'>{html.escape(m['rater_token'])}</span> · "
            f"<strong>{html.escape(m['effective_group'])}</strong> · "
            f"Rating: {m['rating'] if m['rating'] is not None else 'N/A'}/5 · "
            f"{m['redaction_count']} redactions"
        )
        if preview_mode.startswith("Side-by-Side"):
            left, right = st.columns(2)
            with left:
                st.markdown(
                    f"<div class='exec-card'><div style='font-size:12px;color:#64748B;margin-bottom:6px;'>Raw Input (Local Only) · {html.escape(m['original_group'])}</div>"
                    f"<div style='font-size:14px;line-height:1.55;'>{html.escape(m['raw_comment'])}</div></div>",
                    unsafe_allow_html=True,
                )
            with right:
                st.markdown(
                    f"<div class='exec-card'><div style='font-size:12px;margin-bottom:6px;'>{header_line}</div>"
                    f"<div style='font-size:14px;line-height:1.55;'>{render_highlighted_tokens(m['masked_comment'])}</div></div>",
                    unsafe_allow_html=True,
                )
        elif preview_mode.startswith("Masked"):
            st.markdown(
                f"<div class='exec-card'><div style='font-size:12px;margin-bottom:6px;'>{header_line}</div>"
                f"<div style='font-size:14px;line-height:1.55;'>{render_highlighted_tokens(m['masked_comment'])}</div></div>",
                unsafe_allow_html=True,
            )
        else:
            st.markdown(
                f"<div class='exec-card'><div style='font-size:12px;color:#64748B;margin-bottom:6px;'>{html.escape(m['original_group'])}</div>"
                f"<div style='font-size:14px;line-height:1.55;'>{html.escape(m['raw_comment'])}</div></div>",
                unsafe_allow_html=True,
            )

    if st.button("Run AI Synthesis & Bias Audit (Masked Payload Only)", type="primary"):
        with st.spinner("Transmitting masked payload to Gemini and computing explainable synthesis, bias audit, and 30-60-90 IDP..."):
            try:
                add_audit_log(
                    "Privacy",
                    "Privacy Shield",
                    "Masked Payload Transmitted",
                    f"{privacy_result['total_redactions']} PII items redacted; {len(privacy_result['masked_entries'])} entries sent.",
                )
                result = call_gemini_analysis(privacy_result)
                st.session_state.analysis = result
                st.session_state.bias_decisions = {
                    b["id"]: "pending" for b in result.get("biasAudit", [])
                }
                st.session_state.sign_off["approved"] = False
                st.session_state.sign_off["signed_at"] = None
                provider_label = result.get("_providerUsed", "AI Engine")
                add_audit_log(
                    "Synthesis",
                    provider_label,
                    "Draft Synthesis Generated",
                    f"Objectivity {result['metrics']['objectivityScore']}% · Alignment {result['metrics']['raterAlignmentIndex']}% · {len(result.get('biasAudit', []))} bias flags · {len(result.get('poshAlerts', []))} POSH alerts.",
                )
                if result.get("poshAlerts"):
                    add_audit_log(
                        "POSH Escalation",
                        "Safety Guardrail",
                        "POSH Alert Quarantined",
                        f"{len(result['poshAlerts'])} confidential item(s) excluded from IDP & coaching brief.",
                    )
                st.success("Synthesis complete! Open Tab 2 (Synthesis & Bias Audit) to inspect results.")
                st.rerun()
            except Exception as exc:
                st.error(f"Synthesis failed: {exc}")


# ===========================================================================
# TAB 2: SYNTHESIS & BIAS AUDIT
# ===========================================================================
with tab2:
    if analysis is None:
        st.info("Run **AI Synthesis & Bias Audit** in Tab 1 first to view explainable multi-rater synthesis and fairness metrics.")
    else:
        metrics = analysis["metrics"]
        st.subheader(f"Developmental Synthesis · {privacy_result['employee_token']} — {privacy_result['role_title']}")
        st.write(analysis["executiveSummary"])

        k1, k2, k3, k4 = st.columns(4)
        k1.metric("Behavior-vs.-Trait Objectivity", f"{metrics['objectivityScore']}%")
        k2.metric("Rater Alignment Index", f"{metrics['raterAlignmentIndex']}%")
        resolved_bias = sum(1 for v in st.session_state.bias_decisions.values() if v != "pending")
        k3.metric("Bias Flags Reviewed", f"{resolved_bias}/{len(analysis.get('biasAudit', []))}")
        posh_alerts = analysis.get("poshAlerts", [])
        k4.metric("POSH / Misconduct Screen", f"{len(posh_alerts)} Quarantined" if posh_alerts else "Clear")
        st.caption(f"{metrics['objectivityRationale']} · {metrics['alignmentLabel']}")

        # Red HR-Only Confidential POSH Quarantine Card
        if posh_alerts:
            for alert in posh_alerts:
                st.markdown(
                    f"""
                    <div class="posh-card">
                      <strong>HR-ONLY CONFIDENTIAL ESCALATION · POSH / WORKPLACE MISCONDUCT QUARANTINE</strong>
                      <div style="font-size:12px;margin-top:4px;">Excluded from Employee IDP &amp; 1:1 Coaching Brief · {html.escape(alert['category'])} · {html.escape(alert['raterToken'])} · Severity: {html.escape(alert['severity'])}</div>
                      <div style="background:#FFFFFF;border:1px solid #FECACA;border-radius:6px;padding:10px 12px;margin:10px 0;font-size:14px;">
                        &ldquo;{html.escape(alert['redactedExcerpt'])}&rdquo;
                      </div>
                      <div style="font-size:13px;"><strong>Why Quarantined:</strong> {html.escape(alert['rationale'])}</div>
                      <div style="font-size:13px;margin-top:4px;"><strong>Recommended HR / IC Action:</strong> {html.escape(alert['recommendedHrAction'])}</div>
                    </div>
                    """,
                    unsafe_allow_html=True,
                )

        col_s, col_b = st.columns(2)
        with col_s:
            st.markdown("#### Consensus Strengths")
            for idx, item in enumerate(analysis.get("consensusStrengths", [])):
                with st.container(border=True):
                    new_theme = st.text_input("Theme", value=item["theme"], key=f"str_t_{idx}")
                    new_sum = st.text_area("Summary", value=item["summary"], key=f"str_s_{idx}", height=85)
                    item["theme"] = new_theme
                    item["summary"] = new_sum
                    st.caption(f"{item['raterCount']} raters · {', '.join(item.get('raterGroups', []))}")
                    for ev in item.get("evidenceQuotes", []):
                        st.markdown(
                            f"<div class='evidence-box'><span class='mono-meta'>{html.escape(ev['raterToken'])}</span> · "
                            f"{html.escape(ev['raterGroup'])}: &ldquo;{html.escape(ev['quote'])}&rdquo;</div>",
                            unsafe_allow_html=True,
                        )

        with col_b:
            st.markdown("#### Key Developmental Blind Spots")
            for idx, item in enumerate(analysis.get("blindSpots", [])):
                with st.container(border=True):
                    new_theme = st.text_input("Theme", value=item["theme"], key=f"bs_t_{idx}")
                    new_sum = st.text_area("Summary", value=item["summary"], key=f"bs_s_{idx}", height=85)
                    item["theme"] = new_theme
                    item["summary"] = new_sum
                    st.caption(f"{item['raterCount']} raters · {', '.join(item.get('raterGroups', []))}")
                    if item.get("selfVsOthersNote"):
                        st.info(f"Perception Gap: {item['selfVsOthersNote']}")
                    for ev in item.get("evidenceQuotes", []):
                        st.markdown(
                            f"<div class='evidence-box'><span class='mono-meta'>{html.escape(ev['raterToken'])}</span> · "
                            f"{html.escape(ev['raterGroup'])}: &ldquo;{html.escape(ev['quote'])}&rdquo;</div>",
                            unsafe_allow_html=True,
                        )

        if analysis.get("divergenceGaps"):
            st.markdown("#### Cross-Rater Divergence Gaps")
            for gap in analysis["divergenceGaps"]:
                with st.container(border=True):
                    st.markdown(f"**{gap['dimension']}** · `{gap['comparisonLabel']}`")
                    gc1, gc2 = st.columns(2)
                    gc1.write(f"**Perspective A:** {gap['groupAPerspective']}")
                    gc2.write(f"**Perspective B:** {gap['groupBPerspective']}")
                    st.caption(f"Coaching Implication: {gap['coachingImplication']}")

        st.divider()
        st.markdown("#### Built-In Bias, Cultural-Hedge & Fairness Audit")
        bias_list = analysis.get("biasAudit", [])
        bias_types = ["All"] + sorted({b["biasType"] for b in bias_list})
        chosen_filter = st.selectbox("Filter Bias Category", bias_types)
        filtered_bias = bias_list if chosen_filter == "All" else [b for b in bias_list if b["biasType"] == chosen_filter]

        for flag in filtered_bias:
            bid = flag["id"]
            decision = st.session_state.bias_decisions.get(bid, "pending")
            with st.container(border=True):
                st.markdown(
                    f"**{flag['biasType']}** · `{flag['raterToken']}` · {flag['raterGroup']} · "
                    f"Severity: **{flag['severity']}** · Status: **{decision.title()}**"
                )
                bc1, bc2 = st.columns(2)
                bc1.markdown(f"**Flagged Excerpt:**\n> \"{flag['originalExcerpt']}\"\n\n*Why flagged:* {flag['explanation']}")
                bc2.markdown(f"**Neutral Behavior-Based Rewrite:**\n> \"{flag['neutralRewrite']}\"")
                a1, a2, _ = st.columns([1.4, 1.4, 4])
                if a1.button("Accept Rewrite", key=f"acc_{bid}", type="primary" if decision == "accepted" else "secondary"):
                    st.session_state.bias_decisions[bid] = "accepted"
                    st.session_state.sign_off["approved"] = False
                    add_audit_log("Bias Review", "HRBP", "Accepted Neutral Rewrite", f"{flag['biasType']} ({flag['raterToken']})")
                    st.rerun()
                if a2.button("Dismiss Flag", key=f"dis_{bid}"):
                    st.session_state.bias_decisions[bid] = "dismissed"
                    st.session_state.sign_off["approved"] = False
                    add_audit_log("Bias Review", "HRBP", "Dismissed Bias Flag", f"{flag['biasType']} ({flag['raterToken']})")
                    st.rerun()


# ===========================================================================
# TAB 3: EDITABLE 30-60-90 DAY IDP & 1:1 COACHING BRIEF
# ===========================================================================
with tab3:
    if analysis is None:
        st.info("Run **AI Synthesis & Bias Audit** in Tab 1 to generate the editable 30-60-90 Day Development Plan and 1:1 Brief.")
    else:
        idp = analysis["idpPlan"]
        brief = analysis["coachingBrief"]
        st.subheader(f"Editable 30-60-90 Day Development Plan · {privacy_result['role_title']}")
        if analysis.get("poshAlerts"):
            st.caption(f"{len(analysis['poshAlerts'])} quarantined POSH alert(s) excluded from this plan.")

        idp["focusGoal"] = st.text_area("90-Day Developmental Focus Goal", value=idp["focusGoal"], height=75)

        for key, title in [
            ("days30", "Days 1–30 · Immediate Rhythm & Clarity"),
            ("days60", "Days 31–60 · Stretch Ownership & Practice"),
            ("days90", "Days 61–90 · Sustained Habits & Checkpoints"),
        ]:
            st.markdown(f"#### {title}")
            items = idp.get(key, [])
            for idx, act in enumerate(items):
                with st.container(border=True):
                    c_title, c_mod = st.columns([2, 1])
                    act["actionTitle"] = c_title.text_input("Action Title", value=act["actionTitle"], key=f"{key}_t_{idx}")
                    modalities = ["On-the-Job Stretch", "Internal Mentoring", "Micro-Learning", "Peer Shadowing"]
                    cur_idx = modalities.index(act["modality"]) if act["modality"] in modalities else 0
                    act["modality"] = c_mod.selectbox("Modality", modalities, index=cur_idx, key=f"{key}_m_{idx}")
                    act["description"] = st.text_area("Description", value=act["description"], key=f"{key}_d_{idx}", height=70)
                    c_own, c_chk = st.columns(2)
                    act["owner"] = c_own.text_input("Owner / Partner", value=act["owner"], key=f"{key}_o_{idx}")
                    act["successCheckpoint"] = c_chk.text_input("Observable Success Checkpoint", value=act["successCheckpoint"], key=f"{key}_c_{idx}")

            if st.button(f"+ Add Action to {title.split('·')[0].strip()}", key=f"add_{key}"):
                items.append(
                    {
                        "id": f"custom-{key}-{len(items)+1}",
                        "actionTitle": "New Coaching Action",
                        "description": "Define concrete workplace behavior to practice.",
                        "modality": "On-the-Job Stretch",
                        "owner": "Employee + Manager",
                        "successCheckpoint": "Verified in bi-weekly 1:1.",
                    }
                )
                st.session_state.sign_off["approved"] = False
                add_audit_log("IDP Edit", "HRBP", "Added Custom Action", title)
                st.rerun()

        st.divider()
        st.subheader("Manager 1:1 Coaching Conversation Guide")
        brief["openingScript"] = st.text_area("Recommended Opening Script", value=brief["openingScript"], height=100)
        st.markdown("**Coaching Questions**")
        for idx, q in enumerate(brief.get("coachingQuestions", [])):
            q["question"] = st.text_input(f"Question {idx + 1}", value=q["question"], key=f"cq_{idx}")
            st.caption(f"Intent: {q['intent']}")

        tc1, tc2 = st.columns(2)
        with tc1:
            st.markdown("**Constructive Framing Tips**")
            for tip in brief.get("constructiveFramingTips", []):
                st.markdown(f"- {tip}")
        with tc2:
            st.markdown("**Guardrails — What to Avoid**")
            for avoid in brief.get("thingsToAvoid", []):
                st.markdown(f"- {avoid}")


# ===========================================================================
# TAB 4: MANDATORY HRBP SIGN-OFF & VERBATIM AUDIT LOG
# ===========================================================================
def build_final_markdown(analysis_data: dict[str, Any], priv: dict[str, Any], sign: dict[str, Any]) -> str:
    idp = analysis_data["idpPlan"]
    brief = analysis_data["coachingBrief"]
    lines = [
        f"# {APP_TITLE} — Human-Signed 30-60-90 Day IDP & 1:1 Brief",
        "",
        f"- **Subject Token:** {priv['employee_token']}",
        f"- **Role:** {priv['role_title']} ({priv['department']})",
        f"- **Review Cycle:** {priv['review_cycle']}",
        f"- **Approved By:** {sign['reviewer_name']} ({sign['reviewer_designation']})",
        f"- **Signed At:** {sign['signed_at']}",
        "- **DPDP Act (2023) Notice:** Strictly an advisory developmental plan—never an automated rating, increment decision, bell-curve ranking, or PIP trigger.",
        "",
        "## Developmental Summary",
        analysis_data["executiveSummary"],
        "",
        "## Consensus Strengths",
    ]
    for s in analysis_data.get("consensusStrengths", []):
        lines.append(f"- **{s['theme']}** ({s['raterCount']} raters): {s['summary']}")
    lines += ["", "## Key Developmental Blind Spots"]
    for b in analysis_data.get("blindSpots", []):
        lines.append(f"- **{b['theme']}** ({b['raterCount']} raters): {b['summary']}")
    lines += ["", "## 30-60-90 Day Development Plan", f"**90-Day Focus Goal:** {idp['focusGoal']}"]
    for key, label in [("days30", "Days 1–30"), ("days60", "Days 31–60"), ("days90", "Days 61–90")]:
        lines += ["", f"### {label}"]
        for a in idp.get(key, []):
            lines.append(
                f"- **{a['actionTitle']}** [{a['modality']} · Owner: {a['owner']}]: {a['description']} "
                f"— *Success Checkpoint:* {a['successCheckpoint']}"
            )
    lines += [
        "",
        "## Manager 1:1 Coaching Conversation Guide",
        f"**Opening Script:** \"{brief['openingScript']}\"",
        "",
        "### Coaching Questions",
    ]
    for idx, q in enumerate(brief.get("coachingQuestions", []), 1):
        lines.append(f"{idx}. **{q['question']}** *(Intent: {q['intent']})*")
    lines += ["", "### Constructive Framing Tips"]
    for t in brief.get("constructiveFramingTips", []):
        lines.append(f"- {t}")
    return "\n".join(lines)


with tab4:
    if analysis is None:
        st.info("Run **AI Synthesis & Bias Audit** in Tab 1 to complete HRBP verification and inspect the audit ledger.")
    else:
        st.subheader("Mandatory Human HRBP Approval Checkpoint")
        has_posh = len(analysis.get("poshAlerts", [])) > 0

        if not sign_off["approved"]:
            if has_posh:
                sign_off["posh_confirmed"] = st.checkbox(
                    "I confirm this flagged POSH/misconduct item has been routed separately to HR / Internal Committee (IC) and excluded from the coaching plan.",
                    value=sign_off["posh_confirmed"],
                )
            rc1, rc2 = st.columns(2)
            sign_off["reviewer_name"] = rc1.text_input("Reviewing HRBP Full Name *", value=sign_off["reviewer_name"], placeholder="e.g. Kavita Nair")
            sign_off["reviewer_designation"] = rc2.text_input("Designation / Function *", value=sign_off["reviewer_designation"], placeholder="e.g. Senior HRBP")
            sign_off["advisory_confirmed"] = st.checkbox(
                "I have verified the anonymized evidence and confirm this output is an advisory development plan—not an automated rating, increment decision, or PIP trigger.",
                value=sign_off["advisory_confirmed"],
            )

            can_approve = (
                len(sign_off["reviewer_name"].strip()) >= 2
                and len(sign_off["reviewer_designation"].strip()) >= 2
                and sign_off["advisory_confirmed"]
                and (not has_posh or sign_off["posh_confirmed"])
            )

            if st.button("Approve & Sign Off", type="primary", disabled=not can_approve):
                sign_off["approved"] = True
                sign_off["signed_at"] = datetime.now(timezone.utc).strftime("%d %b %Y, %H:%M:%S UTC")
                add_audit_log(
                    "Sign-Off",
                    f"{sign_off['reviewer_name'].strip()} ({sign_off['reviewer_designation'].strip()})",
                    "Approved & Signed Off",
                    "DPDP developmental attestation confirmed; final exports unlocked.",
                )
                st.rerun()
        else:
            st.success(
                f"Signed off by **{sign_off['reviewer_name']}** ({sign_off['reviewer_designation']}) at {sign_off['signed_at']}."
            )
            if st.button("Re-open Draft for Edits"):
                sign_off["approved"] = False
                sign_off["signed_at"] = None
                add_audit_log("Sign-Off", sign_off["reviewer_name"], "Re-opened Draft", "Exports re-locked pending re-approval.")
                st.rerun()

        st.markdown("#### Final Export Controls (Locked Until Human HRBP Sign-Off)")
        final_md = build_final_markdown(analysis, privacy_result, sign_off) if sign_off["approved"] else ""
        ec1, ec2 = st.columns(2)
        ec1.download_button(
            "Download Final Human-Signed IDP & 1:1 Brief (.md)",
            data=final_md,
            file_name="human_signed_30_60_90_idp.md",
            mime="text/markdown",
            disabled=not sign_off["approved"],
            use_container_width=True,
        )
        ec2.download_button(
            "Download Governance Audit Trail (.json)",
            data=json.dumps(
                {
                    "app": APP_TITLE,
                    "signOff": sign_off,
                    "privacySummary": {
                        "totalRedactions": privacy_result["total_redactions"],
                        "kAnonymityActive": privacy_result["k_anonymity_active"],
                        "kAnonymitySummary": privacy_result["k_anonymity_summary"],
                    },
                    "biasDecisions": st.session_state.bias_decisions,
                    "auditLog": st.session_state.audit_log,
                },
                indent=2,
            ),
            file_name="hrbp_audit_log.json",
            mime="application/json",
            disabled=not sign_off["approved"],
            use_container_width=True,
        )

        st.divider()
        st.subheader("Verbatim Evidence & Governance Audit Ledger")
        at1, at2, at3 = st.tabs(["PII Redactions & k-Anonymity", "Bias Flag Decisions", "HRBP Decision Audit Trail"])

        with at1:
            if privacy_result["k_anonymity_summary"]:
                st.warning(privacy_result["k_anonymity_summary"])
            st.dataframe(pd.DataFrame(privacy_result["redactions"]), use_container_width=True, hide_index=True)

        with at2:
            bias_rows = [
                {
                    "Rater Token": b["raterToken"],
                    "Bias Type": b["biasType"],
                    "Decision": st.session_state.bias_decisions.get(b["id"], "pending").title(),
                    "Adopted / Original Text": (
                        b["neutralRewrite"]
                        if st.session_state.bias_decisions.get(b["id"]) == "accepted"
                        else b["originalExcerpt"]
                    ),
                }
                for b in analysis.get("biasAudit", [])
            ]
            st.dataframe(pd.DataFrame(bias_rows), use_container_width=True, hide_index=True)

        with at3:
            st.dataframe(pd.DataFrame(st.session_state.audit_log), use_container_width=True, hide_index=True)
