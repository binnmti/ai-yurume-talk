const { ApplicationInsights } = Microsoft.ApplicationInsights;
const insights = new ApplicationInsights({
  config: {
    connectionString: document.currentScript.dataset.connection,
    disableCookiesUsage: true,
  },
});
insights.loadAppInsights();
insights.trackPageView();

// player.js が知らせる、再生の始まりとどこまで聴いたか
addEventListener('listen', ({ detail }) => insights.trackEvent({ name: 'listen', properties: detail }));
