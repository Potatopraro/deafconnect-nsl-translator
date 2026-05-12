# NSL Model — Training Guide

Place your trained YOLOv8 weights file (e.g. `nsl_best.pt`) in this directory,
then set `NSL_MODEL_PATH=models/nsl_best.pt` in your `.env`.

---

## Pioneer NSL Dataset

| Property       | Value                                      |
|----------------|--------------------------------------------|
| Images         | 5 000 (labelled hand-sign frames)          |
| Classes        | 137 Nigerian Sign Language signs           |
| Resolution     | 640 × 640 px (YOLOv8 standard)            |
| Format         | YOLO annotation format (`.txt` labels)     |
| Reference      | Adeyanju et al., 2021 — ACM CHI            |

**Request access:** Contact the authors or check the dataset repository linked
in the paper: https://doi.org/10.1145/3491102.3502132

---

## Training a Custom YOLOv8 Model

```bash
# 1. Install ultralytics
pip install ultralytics

# 2. Prepare dataset in YOLO format:
#    datasets/
#      images/train/   *.jpg
#      images/val/     *.jpg
#      labels/train/   *.txt   (class_id cx cy w h — normalised)
#      labels/val/     *.txt
#      data.yaml

# data.yaml example:
# path: ./datasets
# train: images/train
# val:   images/val
# nc: 137
# names: [Hello, ThankYou, Please, ...]   # 137 NSL classes

# 3. Train
yolo detect train \
  data=datasets/data.yaml \
  model=yolov8n.pt \
  imgsz=640 \
  epochs=100 \
  batch=16 \
  name=nsl_v1 \
  flipud=0.0 \
  fliplr=0.0   # disable flipping — handedness matters in NSL

# 4. Best weights saved to:
#    runs/detect/nsl_v1/weights/best.pt

# 5. Copy to this directory and update .env:
cp runs/detect/nsl_v1/weights/best.pt models/nsl_best.pt
# .env: NSL_MODEL_PATH=models/nsl_best.pt
```

---

## NSL-2-AUDIO Architecture

```
┌─────────────┐    ┌──────────────────┐    ┌──────────────────┐
│  Camera     │    │  YOLOv8 Detector │    │  NSL Dictionary  │
│  Frame      │───▶│  (Pioneer NSL    │───▶│  137 classes →   │
│  640×640    │    │   Dataset)       │    │  English gloss   │
└─────────────┘    └──────────────────┘    └────────┬─────────┘
                                                    │
                              ┌─────────────────────▼──────────────────────┐
                              │  Optional: seq2seq translation              │
                              │  English → Yoruba / Hausa / Igbo           │
                              │  (integrate Google Translate or fine-tuned  │
                              │   Helsinki-NLP/opus-mt-en-yo model)         │
                              └─────────────────────┬──────────────────────┘
                                                    │
                                         ┌──────────▼──────────┐
                                         │  gTTS MP3 output    │
                                         │  /static/audio/*.mp3│
                                         └─────────────────────┘
```

---

## Class List (first 41 of 137)

```python
NSL_DICTIONARY = {
    0: "Hello",      1: "Thank you",  2: "Please",   3: "Yes",
    4: "No",         5: "Help",       6: "I",         7: "You",
    8: "We",         9: "Name",      10: "What",     11: "Where",
   12: "When",      13: "How",       14: "Good",     15: "Bad",
   16: "Water",     17: "Food",      18: "Eat",      19: "Drink",
   20: "Come",      21: "Go",        22: "Stop",     23: "Family",
   24: "Mother",    25: "Father",    26: "Child",    27: "Doctor",
   28: "Hospital",  29: "Pain",      30: "Love",     31: "Friend",
   32: "School",    33: "Learn",     34: "Work",     35: "Money",
   36: "Time",      37: "Today",     38: "Tomorrow", 39: "Morning",
   40: "Night",
   # ... extend to 136 with full Pioneer NSL Dataset labels
}
```
