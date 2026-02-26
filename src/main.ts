import './styles.css';
import { API_BASE_URL } from './config';
import { getHealth, getProviders, getWhoAmI, logout, startLogin, testProviderCall } from './api';
import type { ProviderInfo, WhoAmI } from './types';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) {
  throw new Error('Missing app root');
}
const appRoot = app;

type AppState = {
  loading: boolean;
  providers: ProviderInfo[];
  identity: WhoAmI | null;
  authError: string | null;
  infoMessage: string | null;
  testCallResult: unknown;
};

const state: AppState = {
  loading: true,
  providers: [],
  identity: null,
  authError: null,
  infoMessage: null,
  testCallResult: null
};

void init();

async function init(): Promise<void> {
  try {
    const [health, providers] = await Promise.all([getHealth(), getProviders()]);
    if (health.status !== 'ok') {
      state.authError = 'API health check failed.';
    }
    state.providers = providers;

    try {
      state.identity = await getWhoAmI();
      state.authError = null;
    } catch (error) {
      state.identity = null;
      state.authError = getErrorMessage(error);
    }
  } catch (error) {
    state.authError = getErrorMessage(error);
  } finally {
    state.loading = false;
    render();
  }
}

function render(): void {
  appRoot.innerHTML = `
    <main class="layout">
      <header>
        <h1>OAuth Integration Harness</h1>
        <p class="meta">API: ${escapeHtml(API_BASE_URL)}</p>
      </header>

      <section class="panel">
        <h2>Providers</h2>
        ${renderProviders()}
      </section>

      <section class="panel">
        <h2>Session</h2>
        ${renderSession()}
      </section>

      <section class="panel">
        <h2>Provider API</h2>
        <button id="test-call" ${state.identity ? '' : 'disabled'}>POST /api/test/call</button>
        <pre>${formatJson(state.testCallResult)}</pre>
      </section>
    </main>
  `;

  bindEvents();
}

function renderProviders(): string {
  if (state.loading) {
    return '<p>Loading...</p>';
  }

  if (state.providers.length === 0) {
    return '<p>No providers configured on API.</p>';
  }

  const buttons = state.providers
    .map((provider) => `<button data-login="${escapeHtml(provider.registrationId)}">Login with ${escapeHtml(provider.displayName || provider.registrationId)}</button>`)
    .join('');

  return `<div class="button-row">${buttons}</div>`;
}

function renderSession(): string {
  if (state.loading) {
    return '<p>Loading session...</p>';
  }

  if (!state.identity) {
    return `
      <p>Not authenticated.</p>
      <p class="error">${escapeHtml(state.authError ?? 'Authenticate with a provider.')}</p>
    `;
  }

  return `
    <p>Authenticated as <strong>${escapeHtml(state.identity.name ?? state.identity.email ?? state.identity.subject)}</strong></p>
    <div class="button-row">
      <button id="refresh-whoami">Refresh /api/whoami</button>
      <button id="logout">POST /api/logout</button>
    </div>
    <pre>${formatJson(state.identity)}</pre>
    ${state.infoMessage ? `<p class="info">${escapeHtml(state.infoMessage)}</p>` : ''}
  `;
}

function bindEvents(): void {
  for (const element of document.querySelectorAll<HTMLButtonElement>('button[data-login]')) {
    element.addEventListener('click', () => {
      const provider = element.dataset.login;
      if (provider) {
        startLogin(provider);
      }
    });
  }

  const refreshWhoami = document.querySelector<HTMLButtonElement>('#refresh-whoami');
  refreshWhoami?.addEventListener('click', async () => {
    state.infoMessage = null;
    try {
      state.identity = await getWhoAmI();
      state.authError = null;
    } catch (error) {
      state.identity = null;
      state.authError = getErrorMessage(error);
    }
    render();
  });

  const logoutButton = document.querySelector<HTMLButtonElement>('#logout');
  logoutButton?.addEventListener('click', async () => {
    state.infoMessage = null;
    try {
      await logout();
      state.identity = null;
      state.testCallResult = null;
      state.authError = 'Logged out.';
    } catch (error) {
      state.infoMessage = `Logout failed: ${getErrorMessage(error)}`;
    }
    render();
  });

  const testCallButton = document.querySelector<HTMLButtonElement>('#test-call');
  testCallButton?.addEventListener('click', async () => {
    state.infoMessage = null;
    try {
      state.testCallResult = await testProviderCall();
    } catch (error) {
      state.testCallResult = { error: getErrorMessage(error) };
    }
    render();
  });
}

function formatJson(input: unknown): string {
  if (input === null || input === undefined) {
    return '';
  }
  return escapeHtml(JSON.stringify(input, null, 2));
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
