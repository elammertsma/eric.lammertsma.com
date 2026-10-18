# NJT Tracker — Resume Data Pack

**For the resume-design chat.** The numbers below come from NJT Tracker's analytics and production database, pulled October 2, 2026. Use them as written in bullets, stat tiles and charts. Section 7 is guidance for you only. Do not put it on the resume.

---

## 1. The story

- **Product:** NJT Tracker (njttracker.com). A free app for NJ Transit riders: live train track and bus gate numbers, live bus arrivals, a trip planner, push alerts, and a machine-learning track predictor for Penn Station New York. Fully bilingual (English and Spanish).
- **Origin:** built to solve the creator's own commute problem: finding out which track a train leaves from at Penn Station New York, or which gate a bus uses at Port Authority, before the screens show it.
- **How it was built:** completely solo, by a product manager with no developer background. One person covered product, design, data science and machine learning, search engine optimization (SEO), growth and operations. The project became a deliberate test of end-to-end product skill.
- **Launched:** late June 2026.
- **Marketing spend:** $0. All growth is organic.
- **Running cost:** under one cent per day for the whole system, including nightly retraining of the machine-learning model.

### Title options for the resume
- **Recommended:** **Founder & Creator, NJT Tracker**, with the subtitle *"Solo-built: product, design, data science and engineering."* This is honest for a one-person company and still headlines the product work.
- Alternative: **Founder & Head of Product, NJT Tracker**. Use this if the resume targets Head of Product roles and the title should mirror them.

---

## 2. Headline numbers (pick 3–5 for a stat strip)

| Stat tile | Value | Label |
|---|---|---|
| Monthly visitor growth | **12x** | 883 (July) → 10,839 (September) |
| Weekly visitor growth | **31x** | 95 → 2,964 per week in 11 weeks |
| Compound weekly growth | **37%** | week over week, 11 straight weeks |
| Marketing spend | **$0** | 100% organic growth |
| Running cost | **< $0.01/day** | whole system, including nightly ML retraining |
| Track predictor accuracy | **99.5%** | 1,319 of 1,325 predictions correct |
| Track predictor coverage | **81%** | of Penn Station New York departures |
| Early warning | **15 min** | before the station screens (25 min before departure) |
| Average session duration | **6m 10s** | 2.5–6x the transit-site average of 1–2.5 min |
| Bounce rate | **26%** | vs. 50–70% for transit sites (47% cross-industry median) |
| Feature usage growth | **32x** | weekly feature actions, 80 → 2,603 |
| Organic search growth | **12x** | 524 → 6,508 monthly search visitors |
| Shipping pace | **~590 releases** | in about 3.5 months, roughly 6 a day |

---

## 3. Suggested resume bullets

**Summary line**
- Founded and solo-built NJT Tracker, a real-time transit app for NJ Transit riders, to solve my own commute problem. Grew it **12x in two months** to **10,800+ monthly visitors** with **37% compound weekly growth**, **$0 marketing spend** and a running cost of **under a penny a day**.

**Growth and product-market fit**
- Drove **31x weekly visitor growth in 11 weeks** (95 → 2,964), entirely organic, with two-thirds of visitors arriving through search.
- Designed an SEO strategy of about 560 bilingual (English/Spanish) station, route and terminal pages. Monthly search visitors grew **12x** (524 → 6,508) from July to September.
- Grew weekly feature usage **32x** (80 → 2,603 actions) across trip planning, saved departure boards and push-alert sign-ups.
- Achieved an average session of **6m 10s**, 2.5–6x the 1–2.5 minute norm for transit websites, and a **26% bounce rate**, about half the 50–70% typical for transit sites.
- Identified the product's habit loop: riders who use a core feature return **3x as often** as page readers (35% vs. 11%).

**Machine learning**
- Conceived and shipped a self-training machine-learning model that predicts the departure track at Penn Station New York. It names the track for **81% of trains**, **15 minutes before the station screens**, with **99.5% accuracy**. The common "usual track" guess is right only 21% of the time.
- Nearly **doubled the model's coverage** in seven weeks (46% → 82% of trains) while holding accuracy at 99.5%.
- Beat the leading competitor's accuracy (99.5% vs. 99.26%) at equal coverage (81%), and offered it free while the competitor moved predictions behind a paywall.
- Defined the model's serving rules: it shows a predicted track only when it is at least 90% confident and the official screens have not yet posted one.

**Execution**
- Shipped about **590 releases in 3.5 months**, roughly 6 a day, as a non-developer working solo.
- Built the whole system to run for **under one cent per day**, including nightly model retraining.
- Audited the analytics and found a tracking flaw that overcounted visitors, then rebuilt reporting on reliable metrics.

---

## 4. Chart specs with data

Visitors = unique visitors, bots excluded. Weeks start on Monday.

### Chart A — Weekly visitors (hero chart)
- **Type:** line or area chart on a linear y-axis.
- **Title:** "31x weekly visitor growth in 11 weeks"
- **Callout:** "37% compound weekly growth · $0 marketing"

```csv
week_starting,weekly_visitors
2026-06-29,95
2026-07-06,121
2026-07-13,240
2026-07-20,312
2026-07-27,375
2026-08-03,499
2026-08-10,623
2026-08-17,968
2026-08-24,1374
2026-08-31,1469
2026-09-07,2599
2026-09-14,2964
```

### Chart B — Monthly visitors and page views
- **Type:** grouped bars.
- **Title:** "12x monthly growth, July to September"

```csv
month,monthly_visitors,monthly_page_views
July 2026,883,1692
August 2026,3742,6989
September 2026,10839,20273
```

### Chart C — Track predictor: coverage doubles, accuracy holds
- **Type:** coverage as bars or a rising line, with accuracy as a flat line near the top. Use one shared 0–100% axis.
- **Title:** "2x the trains predicted, at 99.5% accuracy"

```csv
week_starting,coverage_pct,accuracy_pct
2026-08-10,46.2,99.3
2026-08-17,42.5,99.5
2026-09-07,46.6,99.3
2026-09-14,72.8,99.7
2026-09-21,81.0,99.4
2026-09-28,81.9,99.8
```

### Chart D — Model vs. alternatives
- **Type:** horizontal bars or a small table.
- **Title:** "More accurate than the leading competitor"

```csv
approach,coverage_pct,accuracy_pct,minutes_before_departure
NJT Tracker,81,99.5,25
Leading competitor (now paid),81,99.26,25
"Usual track" guess,100,21,
```

### Chart E — Where growth came from
- **Type:** stacked bars by month.
- **Title:** "100% organic: search drives two-thirds of visitors"

```csv
month,organic_search,direct,other
July 2026,524,301,57
August 2026,2540,873,128
September 2026,6508,3149,322
```

### Chart F — Weekly feature actions
- **Type:** line or bars.
- **Title:** "Feature usage up 32x"

```csv
week_starting,weekly_feature_actions
2026-07-20,80
2026-07-27,90
2026-08-03,158
2026-08-10,283
2026-08-17,540
2026-08-24,533
2026-08-31,725
2026-09-07,1400
2026-09-14,2603
```

### Chart G — Engaged riders come back 3x as often (optional)
- **Type:** two bars.

```csv
segment,return_rate_pct
Used a core feature,35
Read a page only,11
```

### Chart H — Engagement vs. transit-website benchmarks
- **Type:** two small paired bar charts, NJT Tracker next to the benchmark.
- **Title:** "Riders stay 3.5x longer and bounce half as often"
- **Labels:** "NJT Tracker" vs. "Transit-site average"

```csv
metric,njt_tracker,transit_site_average,transit_site_range
Average session duration (minutes),6.2,1.75,1-2.5
Bounce rate (%),26,60,50-70
```
(The transit-site average is the midpoint of the benchmark range. NJT Tracker's session duration is 6m 10s.)

---

## 5. Audience facts (for a sentence, not a chart)
- 84% of visitors are on phones. Daily commuters check it on the go.
- The audience is concentrated in New Jersey and New York.
- Fully bilingual, with a Spanish edition for Spanish-speaking riders.

---

## 6. Tech and scope keywords (for a skills line, if useful)
Product strategy · 0→1 product · Product-market fit · SEO / organic growth · Product analytics (PostHog) · Machine learning (CatBoost classification, nightly self-retraining) · Real-time data (GTFS-Realtime, NJ Transit APIs) · Data warehouse (TimescaleDB, Metabase) · Internationalization (English/Spanish) · Cloud infrastructure on a near-zero budget

---

## 7. Guidance for the resume chat only (do not put this on the resume)
- Use only the numbers in this pack. Don't add figures, and don't round 99.5% up to 100%.
- Chart C leaves out the weeks of Aug 24 and Aug 31 on purpose. A system outage hit those weeks; it didn't reflect the model's performance.
- End growth charts at the week of Sept 14.
- Don't name the competitor.
- Cite the session and bounce benchmarks as "transit-website benchmarks". They come from published industry averages, not from a named study.
- Session duration and bounce rate cover Sept 21 – Oct 2, 2026.
- Don't mention the native mobile app or page ratings. Both are too small to be meaningful.
