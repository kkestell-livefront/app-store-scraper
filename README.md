# App Store Scraper

Scrape data from app stores.

## Quick Start

```typescript
import { apple, google } from "app-store-scraper";

const appleOptions = { appId: "com.facebook.Facebook" }

console.log(await apple.app(appleOptions))
console.log(await apple.reviews(appleOptions))
console.log(await apple.ratings(appleOptions))

const googleOptions = { appId: "com.google.android.gm" }

console.log(await google.app(googleOptions))
```
