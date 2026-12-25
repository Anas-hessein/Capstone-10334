"""Landing page for the industrial motor fault diagnosis dashboard."""

import streamlit as st

from utils.theme import card, metrics, note, pipeline, setup_page

setup_page(
    "Motor Fault Diagnosis",
    "Prototype → capture → three connected models → dashboard. Bearing faults, rotor unbalance and shaft misalignment.",
    kicker="CAPSTONE PROJECT / CONDITION MONITORING SYSTEM",
)

st.markdown("""
<div class="ind-card" style="border-top-color:#F5A623;margin-bottom:18px">
  <span class="tag">SYSTEM OVERVIEW</span>
  <h3>From vibration + current signals to an early fault decision</h3>
  <p>
    This prototype instruments a small industrial motor with a current sensor and a
    vibration sensor. It records a precise 3-second window, and a machine-learning model
    will classify the machine condition: <b>healthy</b>, <b>bearing fault</b>,
    <b>rotor unbalance</b> or <b>shaft misalignment</b>. The dashboard you are viewing
    is the presentation and control layer; the model connection is the next milestone.
  </p>
</div>
""", unsafe_allow_html=True)

metrics([
    ("3", "FAULT CLASSES"),
    ("3200 Hz", "CAPTURE RATE"),
    ("3 s", "RECORDING WINDOW"),
    ("2", "SENSOR CHANNELS"),
])

st.markdown("### Signal path")
pipeline([
    ("SCT-013", "motor current"),
    ("ADXL345", "vibration x/y/z"),
    ("Pico W", "3 s capture @ 3200 Hz"),
    ("CSV", "9600 samples"),
    ("3 Models", "original / fine-tuned / features"),
    ("Streamlit", "this dashboard"),
])

st.markdown("### What is inside this dashboard")
c1, c2, c3 = st.columns(3)
with c1:
    st.markdown(card(
        "1 · The Prototype",
        "Explains the hardware, why bearing damage, unbalance and misalignment matter, "
        "and how the 3-second capture turns a mechanical problem into data.",
        tag="PAGE 01",
    ), unsafe_allow_html=True)
with c2:
    st.markdown(card(
        "2 · Model & Testing",
        "Three controls: open live graphs, upload a CSV for window-by-window predictions "
        "from all three saved models, and review every comparison graph with explanation.",
        tag="PAGE 02",
        accent="#5EA8FF",
    ), unsafe_allow_html=True)
with c3:
    st.markdown(card(
        "3 · The Team",
        "The people behind the embedded sensing, the model, and the mechanical fault "
        "analysis. Three photo slots are ready for your pictures.",
        tag="PAGE 03",
        accent="#4CC38A",
    ), unsafe_allow_html=True)

st.markdown("### Navigate")
a, b, c = st.columns(3)
with a:
    st.page_link("pages/1_Prototype.py", label="Open the prototype page", icon="🔧")
with b:
    st.page_link("pages/2_Model.py", label="Open the model page", icon="⚙")
with c:
    st.page_link("pages/3_Team.py", label="Open the team page", icon="👥")

note(
    "<b>Current status:</b> the prototype and 3-second capture work on the Pico W. "
    "All three trained models are now connected. The best one (62 features) reaches <b>86.67%</b> "
    "on completely unseen files.",
    kind="ok",
)

st.caption("Use the left sidebar to switch pages at any time.")
