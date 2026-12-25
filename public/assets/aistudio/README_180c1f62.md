# Motor Fault Diagnosis — Streamlit Website

A 4-page industrial dashboard for the motor prototype. The Pico firmware lives in `..\pico_w\main.py`. **All three trained models are connected** in `pages/2_Model.py`, and the new **Pico W Control** page starts/stops the live reading and captures 3 s or 5 s over Wi-Fi.

## Folder structure

```
capstone_streamlit/
├── .streamlit/config.toml      # industrial dark theme
├── run_site.bat                # start with the venv Python (recommended)
├── Home.py                     # landing page / navigation
├── pages/
│   ├── 1_Prototype.py          # the rig and the three faults
│   ├── 2_Model.py              # 3-model upload / prediction / comparison
│   ├── 3_Team.py               # team name + 3 photo slots
│   └── 4_Pico_Control.py       # start/stop, 3 s & 5 s capture, live charts
├── utils/
│   ├── theme.py                # CSS, cards, metrics, pipeline
│   ├── images.py               # original 8 image slots (still available)
│   ├── model_inference.py      # loads 3 models, windows CSV, predicts
│   ├── pico_client.py          # Wi-Fi client for the Pico's HTTP API
│   └── results_view.py         # comparison charts + all 26 graphs
├── assets/
│   ├── model/                  # 8 older placeholder figures
│   ├── team/                   # 3 team photos
│   └── prototype/              # optional bench photo
├── requirements.txt
└── README.md
```

## Run it

Double-click **`run_site.bat`** in this folder. It always uses the project venv Python
(`C:\Users\enigm\Desktop\capstone_project\venv\Scripts\python.exe`), stops any old
Capstone/Streamlit server, starts one clean server on `http://localhost:8501`, and opens it.

```powershell
cd C:\Users\enigm\Desktop\capstone_streamlit
.\run_site.bat
```

Do **not** start it with the plain `streamlit` or `python` command from a terminal: on this
machine that resolves to the Windows Store Python, which has no working TensorFlow and
causes `No module named 'tensorflow.python'` for both CNN models. If that happens, the site
now shows a red **Wrong Python** banner telling you to use `run_site.bat`.

## Pico W hardware control (new)

The Pico runs **`C:\Users\enigm\Desktop\pico_w\main.py`**. Copy that one file to the
Pico (MicroPico → right-click → **Upload**), then reset the board. It connects to the
`HONOR Pad 10` hotspot automatically, starts its web server on port 80, and shows its
IP address on the OLED.

1. Open **PAGE 04 / HARDWARE CONTROL** (or press **LIVE READING** on page 2).
2. Type the IP from the OLED and press **Connect / refresh**, or press
   **Find Pico on my Wi-Fi** to scan the local network automatically.
3. The page shows the Pico state, signal, free RAM, maximum capture length and the
   files stored on the board.
4. **Start live** / **Stop** control the live reading. The graphs refresh once per
   second.
5. **Capture 3 s** and **Capture 5 s** record 3200 Hz, save
   `t_s,current_a,ax_g,ay_g,az_g` as a CSV **on the Pico**, then download it to the
   browser. Only the newest two captures are kept; the Pico's 848 KB
   filesystem cannot hold more. A 3 s capture takes about 15-20 s in total
   (3 s recording + ~11 s writing the CSV to flash).
6. Tick **Use the last Pico capture** on page 2 to run the three models on that CSV
   without downloading and uploading it again.

If the Pico is low on free RAM, a requested 5 s capture is honestly reduced to 3 s and
the page shows why. 3 s is the guaranteed length. The saved IP is remembered in
`pico_ip.txt` so the next visit reconnects automatically.

Full details, wiring and the API are in `..\pico_w\README.md`.

## The three connected models

| Button | What it does |
|---|---|
| **1 · Original CNN** | `..\capstone_project\best_motor_model.keras` — the first saved CNN, tested as-is. Honest score: **50.00%**. |
| **2 · Fine-tuned CNN** | `..\capstone_project\best_motor_model_finetuned.keras` — the same CNN fine-tuned on the 8 real files. Honest score: **71.67%**. |
| **3 · Feature extraction** | `..\capstone_project\real_results\real_motor_feature_model.pkl` — tuned ExtraTrees on 62 physical features. Honest score: **86.67% (best)**. |

A fourth model (`best_motor_model_hybrid.keras`) is shown only as an honest failed comparison (**52.50%**).

## Upload and prediction

On page 2 choose **THREE MODELS + UPLOAD** and upload any CSV with the normal columns `t_s, current_a, ax_g, ay_g, az_g` — this includes both the Pico captures in `Desktop\real` and every data CSV in `Desktop\data set`. **One row = one sample.** The site converts the raw samples into **2048-sample windows with a 512-sample step** at prediction time, exactly as in training.

**Uploading does no processing.** After choosing the models, window count and step, press
**▶ Run prediction**. A spinner shows while the CSV is read and the windows are cut, then a
progress bar shows each model running. Only when everything finishes are the window table,
counts, timeline, probabilities, final decisions and the single-window graph shown together.
Changing the graph window afterwards is instant and does not re-run the models.

(The site also still accepts older exported window-row CSVs with `s0000_current … s2047_az` columns; it detects that format automatically and reshapes each row to `(2048, 4)`. Text columns like `Normal` are ignored, so no `could not convert string to float` error occurs.)

Before uploading you can choose **How many windows should I predict?** — either type **any number** (for example 1, 2, 3, 7…) or choose **All possible windows**. The number is adaptive: if the file cannot make that many, the site automatically uses the largest number it can. It also has a **Window step** control: **512** (training overlap) or **2048** (one window per 2048-sample block). The combined test file `combined_test_windows.csv` is detected by name and uses step **2048** automatically, so window 1 = Normal, 2 = Bearing Fault, 3 = Rotor Misalignment, 4 = Rotor Unbalance. It tells you:

- how many windows the file can make (9,600 samples → 15 windows),
- if you ask for 20 but only 15 are possible: “You asked for 20 windows, but this file can only make 15. Using 15.”
- if you ask for 2 but only 1 is possible: “You asked for 2 windows, but this file can only make 1. Using 1.”
- if even 1 is impossible: “ERROR: this file cannot make even ONE window. A window needs 2048 samples/rows…”

The site then:

1. Reads only the four sensor columns (`current_a, ax_g, ay_g, az_g`); label/class text columns are never passed to numpy.
2. Cuts the raw samples into **2048-sample windows** (step 512, or 2048 for the combined file), using only the selected number of windows. Only the rows needed are parsed, and runaway counts are capped at **500 windows**, so large files no longer freeze the site.
3. Z-scores raw windows using `real_normalization_stats.npz` for the two CNN models.
4. Computes the same **62 features** for the feature model.
5. Loads each model **only when selected** (TensorFlow is imported lazily, under a lock), which avoids the `No module named 'tensorflow.python'` failure and reduces the first-run freeze.
6. Produces **one prediction per used window** and shows:
   - number of windows and number of predictions,
   - **one selectable window graphed with all 4 sensor values** (`current_a, ax_g, ay_g, az_g`) plus min/mean/max per channel,
   - a per-window table with prediction + confidence for every selected model,
   - class counts (bar chart + table),
   - a decision timeline,
   - average class probabilities,
   - a final majority-vote decision per model.

A 9,600-row / 3-second capture (or a `fold_XX_..._TEST.csv` from `Desktop\data set`) gives **15 windows → 15 predictions** (but you can limit it to 1 or 2).

An **Environment check** expander shows the active Python interpreter and whether each model file exists. If a CNN reports an import error, restart Streamlit with `C:\Users\enigm\Desktop\capstone_project\venv\Scripts\python.exe`.

## Graphs and explanation

Choose **COMPARISON & GRAPHS** to see:

- accuracy comparison and metric cards,
- confusion matrices for fine-tuned, feature and hybrid models,
- graphs grouped per model with a one-line explanation,
- an expander with **all 26 graphs** from `..\capstone_project\real_results\graphs\`.

The short explanation: bearing is easy (low vibration RMS), the two unbalance files behave differently, so CNNs collapse on some folds; the 62-feature model separates the classes best on this small dataset. No random overlapping-window split is used anywhere — all scores are 8-fold leave-one-file-out.

## Dependencies

Installed in the project venv: `streamlit`, `pandas`, `numpy`, `matplotlib`, `scikit-learn`, `scipy`, `joblib`, `tensorflow`.
