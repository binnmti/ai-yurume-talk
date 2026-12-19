const { ApplicationInsights } = Microsoft.ApplicationInsights;
const insights = new ApplicationInsights({
  config: {
    connectionString: document.currentScript.dataset.connection,
    disableCookiesUsage: true,
  },
});
insights.loadAppInsights();
insights.trackPageView();
