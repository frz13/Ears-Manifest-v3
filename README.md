# [RUS]

# Ears Audio Toolkit

Ears Audio Toolkit — расширение для Chrome, которое позволяет настраивать звучание аудио прямо во время воспроизведения в браузере. С помощью эквалайзера можно усиливать или ослаблять отдельные частоты, менять параметры фильтров и просматривать звуковой спектр.

Эта сборка перенесена на **Manifest V3**. Фоновая работа расширения выполняется через Service Worker, а аудиодвижок — в отдельном Offscreen Document.

## Возможности

- Эквализация аудио текущей вкладки в реальном времени.
- Настройка частот и уровня усиления с помощью перемещаемых точек эквалайзера.
- Изменение ширины фильтра (параметра Q) с помощью `Shift` и перетаскивания точки по вертикали.
- Shelf- и notch-фильтры для настройки отдельных участков частотного диапазона.
- Встроенный **Spectrum Visualizer** для просмотра звукового спектра во время воспроизведения.
- **Bass Boost** для быстрого усиления низких частот.
- Создание, применение и удаление пользовательских пресетов эквалайзера.
- Импорт и экспорт пресетов в формате JSON.
- Сброс настроек фильтров.
- Работа с несколькими вкладками и просмотр вкладок, подключённых к Ears, в разделе **Active Tabs**.
- Интерфейс с разделами **Controls**, **Guide** и **Active Tabs**.

## Работа с эквалайзером

Откройте вкладку с аудио и нажмите на значок Ears. Текущая вкладка будет добавлена в расширение. Чтобы добавить другую вкладку, перейдите на неё и снова нажмите на значок Ears.

Каждая точка на графике соответствует фильтру:

- Перемещение точки влево или вправо меняет частоту.
- Перемещение точки вверх или вниз увеличивает или уменьшает усиление выбранных частот.
- Перетаскивание точки по вертикали с зажатой клавишей `Shift` меняет ширину фильтра (Q).

Фиолетовые точки обозначают shelf-фильтры, синие — notch-фильтры. Кнопка **Spectrum Visualizer** включает или отключает отображение звукового спектра.

## Пресеты

Чтобы сохранить настройки эквалайзера, введите имя в поле **Preset Name** и нажмите **Save Preset** или клавишу `Enter`. Для удаления выберите имя пресета в поле и нажмите **Delete Preset**.

Кнопка **Reset Filters** возвращает фильтры к исходным значениям. Кнопки **Export Presets** и **Import Presets** позволяют сохранить пресеты в JSON-файл и загрузить ранее экспортированные настройки.

## Установка

Для этой сборки требуется **Google Chrome 116 или новее**.

1. Скачайте ZIP-архив и распакуйте его в отдельную папку.
2. Откройте `chrome://extensions/` в Chrome.
3. Включите **Режим разработчика**.
4. Нажмите **Загрузить распакованное расширение**.
5. Выберите папку, в которой находится `manifest.json`.

При обновлении уже установленной распакованной сборки выберите новую папку или замените файлы в текущей папке и нажмите **Обновить** на странице расширений. Не удаляйте расширение, если хотите сохранить его локальные данные.

## Manifest V3

В этой версии используется `manifest_version: 3`. Service Worker обрабатывает API расширения, а аудиообработка и Web Audio API работают в отдельном Offscreen Document. Для захвата аудио вкладки применяется `chrome.tabCapture`.

**Manifest V3 port by:** [frz](https://github.com/frz13)

---

# [ENG]

# Ears Audio Toolkit

Ears Audio Toolkit is a Chrome extension that lets you adjust audio while it is playing in the browser. The equalizer can boost or reduce selected frequencies, modify filter parameters, and display the audio spectrum in real time.

This build has been migrated to **Manifest V3**. The extension's background tasks run in a Service Worker, while the audio engine runs in a separate Offscreen Document.

## Features

- Real-time equalization of audio in the current browser tab.
- Frequency and gain adjustment using draggable equalizer points.
- Filter-width (Q) adjustment by holding `Shift` and dragging a point vertically.
- Shelf and notch filters for shaping selected frequency ranges.
- Built-in **Spectrum Visualizer** for viewing the audio spectrum during playback.
- **Bass Boost** for quick low-frequency enhancement.
- Create, apply, and delete custom equalizer presets.
- Import and export presets in JSON format.
- Reset equalizer filters to their default values.
- Multi-tab support and a list of tabs connected to Ears in **Active Tabs**.
- Interface sections: **Controls**, **Guide**, and **Active Tabs**.

## Using the Equalizer

Open a tab with audio and click the Ears extension icon. The current tab will be added to Ears. To add another tab, switch to it and click the Ears icon again.

Each point on the graph represents a filter:

- Dragging a point left or right changes its frequency.
- Dragging a point up or down increases or decreases the gain of the selected frequencies.
- Holding `Shift` while dragging a point vertically changes the filter width (Q).

Purple points represent shelf filters, while blue points represent notch filters. Use **Spectrum Visualizer** to turn the audio spectrum display on or off.

## Presets

To save an equalizer setup, enter a name in the **Preset Name** field and click **Save Preset** or press `Enter`. To delete a preset, select its name in the field and click **Delete Preset**.

**Reset Filters** restores the filters to their default values. **Export Presets** and **Import Presets** let you save presets to a JSON file and load previously exported settings.

## Installation

This build requires **Google Chrome 116 or later**.

1. Download the ZIP archive and extract it to a folder.
2. Open `chrome://extensions/` in Chrome.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the folder containing `manifest.json`.

To update an existing unpacked installation, select the updated folder or replace the files in the current folder and click **Reload** on the extensions page. Do not remove the extension if you want to keep its local data.

## Manifest V3

This build uses `manifest_version: 3`. The Service Worker handles extension APIs, while audio processing and the Web Audio API run in a separate Offscreen Document. Tab audio is captured through `chrome.tabCapture`.

**Manifest V3 port by:** [frz](https://github.com/frz13)
