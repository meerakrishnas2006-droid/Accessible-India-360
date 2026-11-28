---
name: OpenStreetMap geocoding
description: Public Nominatim use in Accessible India 360 and its request limits.
---

Use public Nominatim for explicit place searches and reverse lookups only. Do not turn it into per-keystroke autocomplete; identify the application with a User-Agent and serialize requests to at least one second apart.

**Why:** Public Nominatim usage policy limits request rates and prohibits autocomplete-style use. The report workflow should remain useful without exceeding that shared service's limits.

**How to apply:** Keep local place search immediate, require an explicit action before querying public Nominatim, and retain the server-side throttle and cache when changing geocoding behavior.
