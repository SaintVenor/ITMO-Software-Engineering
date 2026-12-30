<!-- ITMO:generated -->
# ИТМО · Программная инженерия

**[Читать конспекты на сайте →](https://saintvenor.github.io/ITMO-Software-Engineering/)** · [Открыть в Obsidian](#obsidian) · [Сообщить об ошибке](https://github.com/SaintVenor/ITMO-Software-Engineering/issues/new?template=correction.yml)

Здесь хранятся исходники лекций и материалов для подготовки к экзаменам и рубежкам. На сайте можно искать по тексту, переходить между лекциями и открывать интерактивные материалы.

> GitHub показывает часть рисунков и внутренних ссылок Obsidian как обычный текст. Для чтения с формулами и схемами откройте сайт или скачайте хранилище.

Конспекты ведёт студент ИТМО с помощью языковых моделей. В записях возможны ошибки.

## [3 Семестр](3%20%D0%A1%D0%B5%D0%BC%D0%B5%D1%81%D1%82%D1%80/README.md)

| Предмет на сайте | Файлов лекций | Подготовка | Исходники |
| --- | ---: | --- | --- |
| [Базы данных](https://saintvenor.github.io/ITMO-Software-Engineering/3-db.html) | 14 | [РК2. Подготовка к рубежке](https://saintvenor.github.io/ITMO-Software-Engineering/3-db-rk-2.html) | [Открыть](3%20%D0%A1%D0%B5%D0%BC%D0%B5%D1%81%D1%82%D1%80/%D0%91%D0%B0%D0%B7%D1%8B%20%D0%B4%D0%B0%D0%BD%D0%BD%D1%8B%D1%85/README.md) |
| [Математический анализ](https://saintvenor.github.io/ITMO-Software-Engineering/3-math.html) | 8 | [Вопросы к экзамену](https://saintvenor.github.io/ITMO-Software-Engineering/3-math-exam-39d8c01e6107.html) · [Математический анализ. Подготовка к экзамену](https://saintvenor.github.io/ITMO-Software-Engineering/3-math-exam-1944e50ce692.html) | [Открыть](3%20%D0%A1%D0%B5%D0%BC%D0%B5%D1%81%D1%82%D1%80/%D0%9C%D0%B0%D1%82%D0%B5%D0%BC%D0%B0%D1%82%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9%20%D0%B0%D0%BD%D0%B0%D0%BB%D0%B8%D0%B7/README.md) |
| [ООП](https://saintvenor.github.io/ITMO-Software-Engineering/3-oop.html) | 10 | — | [Открыть](3%20%D0%A1%D0%B5%D0%BC%D0%B5%D1%81%D1%82%D1%80/%D0%9E%D0%9E%D0%9F/README.md) |
| [Теория вероятности](https://saintvenor.github.io/ITMO-Software-Engineering/3-prob.html) | 12 | [Вопросы к экзамену](https://saintvenor.github.io/ITMO-Software-Engineering/3-prob-exam-39d8c01e6107.html) · [Теория вероятностей. Подготовка к экзамену](https://saintvenor.github.io/ITMO-Software-Engineering/3-prob-exam-d940d4da6c56.html) | [Открыть](3%20%D0%A1%D0%B5%D0%BC%D0%B5%D1%81%D1%82%D1%80/%D0%A2%D0%B5%D0%BE%D1%80%D0%B8%D1%8F%20%D0%B2%D0%B5%D1%80%D0%BE%D1%8F%D1%82%D0%BD%D0%BE%D1%81%D1%82%D0%B8/README.md) |
| [Технологии ИИ](https://saintvenor.github.io/ITMO-Software-Engineering/3-ai.html) | 8 | — | [Открыть](3%20%D0%A1%D0%B5%D0%BC%D0%B5%D1%81%D1%82%D1%80/%D0%A2%D0%B5%D1%85%D0%BD%D0%BE%D0%BB%D0%BE%D0%B3%D0%B8%D0%B8%20%D0%98%D0%98/README.md) |

## Obsidian

### Скачать конспекты

Чтобы получать новые лекции, установите [Git](https://git-scm.com/downloads). Откройте терминал в папке, где хотите хранить конспекты, и один раз выполните следующие команды.

```sh
git clone https://github.com/SaintVenor/ITMO-Software-Engineering.git
cd ITMO-Software-Engineering
```

Первая команда скачает репозиторий в папку `ITMO-Software-Engineering`. Вторая откроет её в терминале.

Для разового скачивания без Git выберите **Code → Download ZIP** и распакуйте архив. Чтобы обновить такую копию, скачайте свежий архив и распакуйте в отдельную папку. Команда `git pull` работает только в клоне.

### Открыть папку в Obsidian

1. Установите [Obsidian](https://obsidian.md/download). Если уже открыто другое хранилище, перейдите к списку хранилищ.
2. Выберите **Открыть папку как хранилище** (*Open folder as vault*).
3. Укажите корневую папку клона или распакованного архива. В ней рядом лежат `README.md`, `3 Семестр` и скрытая папка `.obsidian`.
4. Откройте **3 Семестр → Теория вероятности → Лекции → Л01**. В разделе «Операции над событиями» вы увидите диаграмму. Для просмотра интерактивных материалов открывайте файлы `.html` в браузере.

Сохраните папку `.obsidian`. В ней уже включены три CSS-сниппета для оформления дерева папок, рисунков и печати. Дополнительные плагины не требуются.

### Получить новые лекции

Откройте терминал в папке `ITMO-Software-Engineering` и выполните две команды.

```sh
git status --short
git pull --ff-only
```

Первая команда покажет локальные изменения отслеживаемых файлов. Вторая скачает новые лекции, рисунки и исправления из GitHub. После обновления откройте то же хранилище в Obsidian. Сообщение `Already up to date.` означает, что новых изменений нет.

Личные записи удобнее вести в отдельных заметках. Если Git сообщает, что обновление затронет ваши правки, сохраните копию изменённых файлов за пределами хранилища и сравните версии перед повторной попыткой. Если история веток разошлась, `--ff-only` остановит обновление без автоматического слияния.

[Как открыть существующее хранилище](https://help.obsidian.md/vault) · [Как работает git pull](https://git-scm.com/docs/git-pull)
