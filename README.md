# App Store Scraper

Scrape data from app stores.

## Quick Start

```typescript
import { google, apple } from "@/index";
import { sort as google_sort } from "@/google/constants"
import { sort as apple_sort } from "@/apple/constants"

// Apple

const FACEBOOK_APP_ID = "com.facebook.Facebook"

console.log(await apple.app({ appId: FACEBOOK_APP_ID }))

console.log(await apple.reviews({ 
    appId: FACEBOOK_APP_ID,
    country: "us",
    sort: apple_sort.RECENT
}))

// Google

const GMAIL_APP_ID = "com.google.android.gm"

console.log(await google.app({ appId: GMAIL_APP_ID}))

console.log(await google.reviews({
    appId: GMAIL_APP_ID,
    sort: google_sort.NEWEST,
    lang: "en",
    country: "us",
    num: 5,
    paginate: false
}))
```
