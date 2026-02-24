// Service Worker MV3
// Abre o Side Panel ao clicar no ícone da extensão (quando suportado).

if (chrome?.sidePanel?.setPanelBehavior) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
}

