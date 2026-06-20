# Play Store Preparation Guide

## App identity

- App name: SNIPEX Associate Hub
- Package name: com.snipex.associatehub
- Category: Education / Business Support

## Digital subscription note

For digital content sold inside Android apps, configure Google Play Billing product IDs:

- starter_monthly
- starter_annual
- growth_monthly
- growth_annual
- leader_monthly
- leader_annual

Do not bypass Google Play Billing for in-app digital subscriptions.

## AAB build preparation

1. Install Android Studio.
2. Install JDK 17+.
3. Configure a native Android WebView or Capacitor project.
4. Set production website URL in `android-app/config.json`.
5. Generate upload keystore.
6. Build signed Android App Bundle `.aab`.
7. Upload through Google Play Console.

## Required Play Console assets

- App icon
- Feature graphic
- Screenshots
- Short description
- Full description
- Privacy policy URL
- Terms URL
- Data safety form
- Subscription product configuration
- Content rating questionnaire
