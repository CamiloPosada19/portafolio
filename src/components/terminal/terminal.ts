const aliases = new Map([
  ['ayuda', 'help'], ['experiencia', 'experience'], ['contacto', 'contact'], ['prueba', 'test'],
]);

function setSafeMode(active: boolean): string {
  const root = document.documentElement;
  const changed = root.classList.contains('safe-mode') !== active;
  root.classList.toggle('safe-mode', active);

  let message = active
    ? '✓ Modo seguro activado. Animaciones deshabilitadas.'
    : '✓ Modo seguro desactivado. ' + (window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'Se respeta la preferencia de movimiento reducido del dispositivo.'
      : 'Animaciones habilitadas.');
  try {
    localStorage.setItem('safeMode', String(active));
  } catch {
    message += ' No se pudo guardar la preferencia para la próxima visita.';
  }
  if (changed) {
    window.dispatchEvent(new CustomEvent('safemodechange', { detail: { active } }));
  }
  return message;
}

export function initCommands(dialog: HTMLDialogElement) {
  const input = dialog.querySelector('input')!;
  const log = dialog.querySelector<HTMLElement>('[role="log"]')!;
  const entry = dialog.querySelector<HTMLTemplateElement>('template[data-entry]')!;
  const responses = new Map<string, HTMLTemplateElement>();
  dialog.querySelectorAll<HTMLTemplateElement>('template[data-response]').forEach(template => {
    responses.set(template.dataset.response!, template);
  });

  const commands = [...responses.keys(), 'safe on', 'safe off', 'clear', 'exit', ...aliases.keys()];
  const history: string[] = [];
  let position = 0;
  let draft = '';

  function execute(raw: string): void {
    const text = raw.trim();
    input.value = '';
    input.focus({ preventScroll: true });
    if (!text) return;

    history.push(text);
    if (history.length > 50) history.shift();
    position = history.length;
    draft = '';

    const key = text.toLowerCase().replace(/\s+/g, ' ');
    const command = aliases.get(key) ?? key;
    if (command === 'exit') return dialog.close();
    if (command === 'clear') return log.replaceChildren();

    const row = entry.content.cloneNode(true) as DocumentFragment;
    row.querySelector('strong')!.textContent = text;
    const answer = row.querySelector('div')!;
    const response = responses.get(command);
    if (command === 'safe on' || command === 'safe off') {
      answer.textContent = setSafeMode(command === 'safe on');
    } else if (response) {
      answer.append(response.content.cloneNode(true));
    } else {
      answer.textContent = 'Comando desconocido. Escribe help para ver las opciones.';
    }
    log.append(row);
    log.scrollTop = log.scrollHeight;
  }

  dialog.querySelector('form')!.addEventListener('submit', event => {
    event.preventDefault();
    execute(input.value);
  });
  dialog.querySelector('[data-clear]')!.addEventListener('click', () => execute('clear'));
  dialog.querySelectorAll<HTMLButtonElement>('[data-command]').forEach(button => {
    button.addEventListener('click', () => execute(button.dataset.command!));
  });

  input.addEventListener('keydown', event => {
    if (event.isComposing || event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'Tab' && input.value) {
      const prefix = input.value.toLowerCase();
      const matches = commands.filter(command => command.startsWith(prefix));
      if (matches.length === 1 && matches[0] !== prefix) {
        event.preventDefault();
        input.value = matches[0];
      }
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (position === history.length) draft = input.value;
      const next = position + (event.key === 'ArrowUp' ? -1 : 1);
      position = Math.max(0, Math.min(history.length, next));
      input.value = history[position] ?? draft;
    }
  });
}
