# DocSee design system

DocSee looks like a container yard: painted steel on concrete, square corners,
plate lettering. Colour means something, so healthy screens stay calm and the
container that needs you stands out.

Run `npm run dev:client` and open `/design-system` to see every token and
component live. That page exists in development only and works without signing in.

## Where things live

| Path                        | Holds                                               |
| --------------------------- | --------------------------------------------------- |
| `src/styles/tokens.css`     | Colour, type, space and shape, for both themes      |
| `src/styles/base.css`       | Reset and element defaults                          |
| `src/styles/layout.css`     | App shell, sidebar, page header, sign-in            |
| `src/styles/components.css` | One block per component                             |
| `src/components/ui/`        | The components; import them from `components/ui`    |
| `src/lib/status.js`         | Which status tone each Docker or PM2 state gets     |
| `src/lib/format.js`         | Bytes, uptime, ages and ports                       |
| `src/lib/toast.js`          | `useToast()`, for `showToast` and `showError`       |

## Colour

- Use semantic tokens (`--surface`, `--ink-2`), never a hex value in a component.
- Each colour holds both themes: `light-dark(light, dark)`. The theme follows the
  system until someone picks one in the sidebar.
- `--primary` is for actions and selection. One primary button per view.
- `--accent`, crane yellow, means "you are here": the brand mark and current page.
- Text pairs meet 4.5:1 contrast and control outlines meet 3:1. Check both themes
  when you change a value.

### Status

| Tone      | States                                  | Marker |
| --------- | --------------------------------------- | ------ |
| `running` | running, online                         | Filled |
| `warning` | paused, restarting, launching, stopping | Filled |
| `danger`  | dead, errored, removing                 | Filled |
| `info`    | created                                 | Hollow |
| `stopped` | exited, stopped, anything unknown       | Hollow |

Stopped is grey because stopping a container is usually deliberate; red is kept
for failures. Always show the state's name next to its colour. Add new states in
`src/lib/status.js`.

## Type

- **Barlow Semi Condensed 600** for titles and key figures.
- **Barlow** for everything else.
- **JetBrains Mono** for text people copy: IDs, paths, ports, commands, logs.

Sentence case everywhere.

## Space and shape

Spacing uses the `--space-*` steps. Corners are 3px on controls and 5px on panels.
Panels are separated by a line, not a shadow; only dialogs, toasts and the open
mobile menu cast one.

## Components

| Component                        | Use it for                                          |
| -------------------------------- | --------------------------------------------------- |
| `PageHeader`                     | The title, description and actions of every page    |
| `Panel`                          | A block of content; `flush` for tables and tabs     |
| `StatStrip`                      | A row of figures, with an optional meter or link    |
| `DataTable`                      | Any list; rows become labelled blocks on phones     |
| `DetailList`                     | Name and value pairs                                |
| `StatusBadge`, `Tag`             | A state; a neutral label                            |
| `Button`, `IconButton`           | Actions; `loading` shows progress in place          |
| `SegmentedControl`, `Tabs`       | Filtering one list; switching between views         |
| `Modal`, `ConfirmDialog`         | A short task; anything that destroys something      |
| `Field`, `EmptyState`, `Spinner` | Inputs; nothing to show; waiting                    |
| `Notice`                         | An error inside a dialog or form                    |
| `Yard`                           | Every container at a glance, on the dashboard       |

- An `IconButton` needs a `label`: it is the button's name and its tooltip.
- Row actions are quiet. The solid red button appears only in a `ConfirmDialog`,
  and its label repeats the action: "Remove volume", not "OK".
- Every failed action says so. Use `showError("Couldn't stop web", err)`, or a
  `Notice` while a dialog is open, because dialogs cover toasts.
- Icons come from `Icon.jsx`. No emoji in the interface.
