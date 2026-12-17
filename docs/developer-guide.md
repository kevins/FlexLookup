# FlexLookup - Developer guide

This guide explains how FlexLookup is built and how to change it: the field control, the script that writes its
manifest, the build and the solution packages, down to the functions that do the work.

**Who it is for.** Developers who want to understand the code, fix something or adapt the control, and makers and
administrators who want to know what it does behind the scenes. To install the control, add it to a form or look up a
setting, read the [README](../README.md) instead.

**What you need.** Some TypeScript or JavaScript, HTML and CSS; how to import a solution and edit a form in the maker
portal ([make.powerapps.com](https://make.powerapps.com)); the tools in [2.1](#21-tools). Nothing about the Power Apps
component framework (PCF): chapter 3 explains it, and [Appendix C](#appendix-c-glossary) is a glossary.

**How to read it.** Read chapters 1 and 2 first: they show the pieces and get a build running in a development
environment. Then go to the chapter you need:

| You want to ... | Read |
| --- | --- |
| Understand how a PCF control works, with FlexLookup as the example | [3](#3-pcf-basics-as-used-in-flexlookup) |
| Find which file does what | [4](#4-architecture) |
| Follow what happens when a record opens, or the user searches, picks, removes or creates a record | [5](#5-key-flows) |
| Change the look, the keyboard handling or the position of the list | [6](#6-the-view-in-detail) and [9.4](#94-change-the-look) |
| Try a change on a form, check a build, or build the packages | [7](#7-testing-your-changes) and [8](#8-building-and-packaging) |
| Make a change: your own publisher, a new setting, another language, another look | [9](#9-customization-recipes) |
| Find out why something doesn't work, or release a version of your own | [10](#10-debugging-and-troubleshooting) and [11](#11-releasing-a-new-version) |
| Look up a setting, a Web API request or a term | [Appendix A](#appendix-a-settings-reference), [B](#appendix-b-web-api-requests) and [C](#appendix-c-glossary) |

**Conventions.**

* Paths are relative to the root of the repository, for example `FlexLookup/index.ts`.
* Code excerpts are copied from the source files; the line above each one names the file and the function. A `// ...`
  line marks lines left out.
* *Italics* mark settings and their choices as the form designer shows them, for example *Display mode* = *Dropdown*.
  **Bold** marks buttons and menu items, for example **Publish all customizations**.
* The guide describes version 1.0.26 of the control (solution version 1.0.26.0), publisher `KV`, prefix `kv`.
* The guide also exists as a Word document with the same content: `docs/FlexLookup - Developer Guide.docx`.

## Contents

* [1. The big picture](#1-the-big-picture)
  * [1.1 What FlexLookup is made of](#11-what-flexlookup-is-made-of)
  * [1.2 How a selection is stored](#12-how-a-selection-is-stored)
  * [1.3 Repository tour](#13-repository-tour)
* [2. Getting set up](#2-getting-set-up)
  * [2.1 Tools](#21-tools)
  * [2.2 Get the code](#22-get-the-code)
  * [2.3 Install and build](#23-install-and-build)
  * [2.4 Check your changes](#24-check-your-changes)
  * [2.5 Try it in a development environment](#25-try-it-in-a-development-environment)
  * [2.6 The same-version rule](#26-the-same-version-rule)
* [3. PCF basics as used in FlexLookup](#3-pcf-basics-as-used-in-flexlookup)
  * [3.1 Terms](#31-terms)
  * [3.2 The manifest and `scripts/manifest.py`](#32-the-manifest-and-scriptsmanifestpy)
  * [3.3 The lifecycle](#33-the-lifecycle)
  * [3.4 Bound properties and outputs](#34-bound-properties-and-outputs)
  * [3.5 Texts and languages](#35-texts-and-languages)
  * [3.6 Styles](#36-styles)
* [4. Architecture](#4-architecture)
  * [4.1 Module map](#41-module-map)
  * [4.2 `index.ts`: the controller](#42-indexts-the-controller)
  * [4.3 `settings.ts`: reading the settings](#43-settingsts-reading-the-settings)
  * [4.4 `data.ts`: Dataverse requests](#44-datats-dataverse-requests)
  * [4.5 `view.ts`: the view interface](#45-viewts-the-view-interface)
  * [4.6 `lookup.ts`: the Lookup mode](#46-lookupts-the-lookup-mode)
  * [4.7 `choice.ts`: Dropdown, Radio buttons and Buttons](#47-choicets-dropdown-radio-buttons-and-buttons)
  * [4.8 `ui.ts`: shared helpers](#48-uits-shared-helpers)
  * [4.9 `strings.ts`: runtime texts](#49-stringsts-runtime-texts)
* [5. Key flows](#5-key-flows)
  * [5.1 Opening a record](#51-opening-a-record)
  * [5.2 Searching](#52-searching)
  * [5.3 Picking and removing](#53-picking-and-removing)
  * [5.4 Recent records](#54-recent-records)
  * [5.5 New records](#55-new-records)
  * [5.6 More... and Advanced lookup](#56-more-and-advanced-lookup)
  * [5.7 Filters](#57-filters)
  * [5.8 Maximum selections and hidden lookup columns](#58-maximum-selections-and-hidden-lookup-columns)
  * [5.9 Required, read-only and locked columns](#59-required-read-only-and-locked-columns)
  * [5.10 The selections summary](#510-the-selections-summary)
* [6. The view in detail](#6-the-view-in-detail)
  * [6.1 Matching the native lookup](#61-matching-the-native-lookup)
  * [6.2 Keyboard](#62-keyboard)
  * [6.3 Focus and the form's keyboard library](#63-focus-and-the-forms-keyboard-library)
  * [6.4 Positioning the list](#64-positioning-the-list)
  * [6.5 Accessibility](#65-accessibility)
  * [6.6 Redraws and scrolling](#66-redraws-and-scrolling)
* [7. Testing your changes](#7-testing-your-changes)
  * [7.1 A test form](#71-a-test-form)
  * [7.2 What to check](#72-what-to-check)
  * [7.3 Checking a build before you release it](#73-checking-a-build-before-you-release-it)
* [8. Building and packaging](#8-building-and-packaging)
* [9. Customization recipes](#9-customization-recipes)
  * [9.1 Your own publisher](#91-your-own-publisher)
  * [9.2 Add a setting](#92-add-a-setting)
  * [9.3 Add a language](#93-add-a-language)
  * [9.4 Change the look](#94-change-the-look)
* [10. Debugging and troubleshooting](#10-debugging-and-troubleshooting)
* [11. Releasing a new version](#11-releasing-a-new-version)
* [Appendix A. Settings reference](#appendix-a-settings-reference)
* [Appendix B. Web API requests](#appendix-b-web-api-requests)
* [Appendix C. Glossary](#appendix-c-glossary)

## 1. The big picture

This chapter shows what FlexLookup is made of, how it stores a selection, and where each piece lives.

### 1.1 What FlexLookup is made of

FlexLookup is a **code component**: a field control built with the **Power Apps component framework (PCF)**,
Microsoft's framework for custom controls. The form creates its class, `FlexLookup` in `FlexLookup/index.ts`, and
calls its methods (3.3). The maker puts it on the field of a lookup column and binds up to 19 more lookup columns that
point to the same table; together the columns hold the selection (1.2).

| Part | What it is | Source |
| --- | --- | --- |
| **The control** `KV.FlexLookup` | Eight TypeScript modules compiled into one file, `bundle.js`, with a style sheet (3.6) and two resx files of setting texts (3.5) | `FlexLookup/` |
| **The manifest** | The control's name, version, 56 properties and files (3.2) | `FlexLookup/ControlManifest.Input.xml`, written by `scripts/manifest.py` |
| **The solution** `FlexLookup` | Version 1.0.26.0, publisher `KV`, prefix `kv`, as an unmanaged and a managed package. It holds the control as the component `kv_KV.FlexLookup`, whose files are stored as web resources under `cc_KV.FlexLookup/` | `solution/`, `scripts/build.mjs` |

Inside the control, a **controller** does the work and a **view** draws the field:

* `index.ts`, the controller, reads the settings (`settings.ts`), asks Dataverse for metadata, views and records
  (`data.ts`), and changes the lookup columns.
* The view, `LookupView` (`lookup.ts`) for *Display mode* = *Lookup* or `ChoiceView` (`choice.ts`) for the others,
  draws the field and handles the mouse and the keyboard. It gets a `Model` to show and reports what the user did
  through `Actions` (`view.ts`); it never changes a column. Both views use `ui.ts` and the texts of `strings.ts`.

The control reads Dataverse through `context.webAPI` and `context.utils`: table metadata, views, the environment's
lookup search settings, and records through FetchXML queries ([Appendix B](#appendix-b-web-api-requests)). It never writes a
record: it changes the lookup columns on the form, and the form saves them with the record (3.4). For what PCF doesn't
offer (hidden and locked fields, the form type, dialogs, recent records, Advanced lookup with a filter) it uses the
app's client API, `Xrm`, always guarded: without `Xrm`, it falls back to a PCF call or leaves the feature out.

**Where it runs.** On the main forms and quick create forms of model-driven apps. On the bulk edit form, which changes
several records at once, the field is read-only and says so.

### 1.2 How a selection is stored

FlexLookup keeps no data of its own. The selection is stored in lookup columns of the form's table, one record per
column, up to 20 columns that all point to the same table. *Lookup 1* to *Lookup 20* name them, in order. The control
replaces the field of *Lookup 1*; the fields of the other columns stay on the form, in a hidden section. For example,
with three lookup columns to the *Client* table:

![FlexLookup in Lookup mode with three selected clients shown as chips](images/lookup-idle.png)

| Setting | Lookup column | Holds |
| --- | --- | --- |
| *Lookup 1* | *Client*, the field FlexLookup replaces | Contoso |
| *Lookup 2* | *Client 2*, in a hidden section | Fabrikam |
| *Lookup 3* | *Client 3*, in a hidden section | Northwind Traders |

Each chip shows the client's name, then its Individual, a chip text column. The rules, all in `index.ts`:

* **Order.** The field shows the records in column order and writes them from *Lookup 1* on (`change`, 3.4): a new
  record goes after the last one, and removing Fabrikam moves Northwind Traders up into *Client 2*.
* **Gaps and repeats.** When columns filled elsewhere leave a gap or hold one record twice, the field shows each
  record once, in column order (`refs`), and the next change closes the gap.
* **How many.** As many records as bound columns, or fewer with *Maximum selections* or *Hidden lookup columns*
  (`limit`, 5.8). With one column, or a limit of 1 while it holds at most one record, the field works as a single
  lookup: a pick replaces the record.

The record's save writes the columns, and everything else in Dataverse sees ordinary lookup columns. With *Selections
summary*, the control also writes the chip texts, separated by semicolons, into a text column (5.10).

### 1.3 Repository tour

The folders and files of the repository. Those marked *not committed* come from the build; Git ignores them.

| Path | What it is |
| --- | --- |
| `.gitignore` | What Git ignores: `node_modules/`, `out/`, `obj/`, `bin/`, `generated/`, `dist/`, MSBuild logs (`*.binlog`), `.vs/`, lock files of open Office documents and operating system files |
| `LICENSE` | The MIT License |
| `README.md` | The documentation for makers and administrators: features, install, settings, messages, troubleshooting |
| `package.json`, `package-lock.json` | The version (2.6), the npm scripts `build`, `build:release` and `typecheck`, Node.js 22 or later, the development packages at exact versions; the lock file pins every npm package for `npm ci` |
| `pcfconfig.json`, `tsconfig.json`, `FlexLookup.pcfproj` | PCF build settings (the output folder `out/controls`, no ESLint step, the browsers the bundle is compiled for); strict TypeScript settings on top of the PCF base configuration, for the files of `FlexLookup/`; the MSBuild project of the control, which the solution project references |
| `FlexLookup/ControlManifest.Input.xml` | The manifest (3.2), generated by `scripts/manifest.py` |
| `FlexLookup/index.ts` | The controller: the class `FlexLookup` that the form creates (4.2) |
| `FlexLookup/settings.ts` | Reads the settings into one `Settings` object and checks the bindings (4.3) |
| `FlexLookup/data.ts` | The Dataverse requests, the FetchXML they carry and their caches (4.4) |
| `FlexLookup/view.ts` | `Model`, `Actions` and `View`: the interface between the controller and the views (4.5) |
| `FlexLookup/lookup.ts` | `LookupView`: the Lookup mode (4.6) |
| `FlexLookup/choice.ts` | `ChoiceView`: Dropdown, Radio buttons and Buttons (4.7) |
| `FlexLookup/ui.ts` | DOM helpers: the element builder, glyphs, table icons, theme colours, the list's layer (4.8) |
| `FlexLookup/strings.ts` | The texts the control shows at run time, in English and French (4.9) |
| `FlexLookup/css/flexlookup.css` | The style sheet of all four display modes (3.6) |
| `FlexLookup/strings/FlexLookup.1033.resx`, `FlexLookup.1036.resx` | Setting names, descriptions and choices in English and in French, generated by `scripts/manifest.py` |
| `FlexLookup/generated/` | *Not committed.* `ManifestTypes.d.ts`, the TypeScript types of the properties (3.4) |
| `scripts/manifest.py` | Writes the manifest, both resx files and the solution version from one table of settings (3.2) |
| `scripts/build.mjs` | The clean release build of both packages (chapter 8) |
| `solution/solution.cdsproj` | The solution project: packs `src/` and the control into an unmanaged and a managed zip |
| `solution/src/Other/Solution.xml` | Unique name `FlexLookup`, description, version, publisher `KV` (prefix `kv`, choice value prefix 72720) |
| `solution/src/Other/Customizations.xml`, `Relationships.xml` | Empty lists: the build adds the control |
| `docs/developer-guide.md`, `docs/images/` | This guide; the screenshots of the README and this guide, and the README's demo animation (`demo.gif`) |
| `docs/FlexLookup - Developer Guide.docx`, `docs/FlexLookup - Technical Reference.docx` | This guide and the README as Word documents |
| `node_modules/`, `out/` | *Not committed.* The npm packages that `npm ci` installs; the built control in `out/controls/FlexLookup/`: `bundle.js`, `ControlManifest.xml`, `css/` and `strings/` |
| `obj/`, `solution/bin/`, `solution/obj/`, `dist/` | *Not committed.* Build output: `solution/bin/Release/` and `dist/` hold the two packages (chapter 8) |

## 2. Getting set up

This chapter takes you from an empty computer to a build and a development loop.

### 2.1 Tools

| Tool | Version | What it is used for |
| --- | --- | --- |
| **Node.js** | 22 or later (`engines` in `package.json`) | npm, the PCF build (`pcf-scripts`) and `scripts/build.mjs` |
| **.NET SDK** | The released packages were built with .NET SDK 7.0 | `dotnet build` of the solution project, which builds the control and packs both packages. The build packages and the .NET Framework reference assemblies come from NuGet at the first build |
| **Python** | 3.10 or later: `scripts/manifest.py` uses `write_text(..., newline=...)` | Only `scripts/manifest.py` (3.2) |
| **Git** | Any recent version | Getting the code |
| **A development environment** | A Dataverse environment where you can import solutions | Trying a build on a real form (2.5, chapter 7) |

`package.json` and the two project files name exact versions of the npm and NuGet build packages. Visual Studio and
the Power Platform CLI aren't needed, and neither is a browser for the build.

### 2.2 Get the code

```powershell
git clone <repository-url> FlexLookup
cd FlexLookup
```

Replace `<repository-url>` with the address of the repository, or of your copy of it.

### 2.3 Install and build

```powershell
npm ci
npm run build
```

`npm ci` installs exactly the versions in `package-lock.json` into `node_modules/`. Run the commands from the root of
the repository:

| Command | What it does | What it writes |
| --- | --- | --- |
| `npm run build` | `pcf-scripts build`: checks the manifest, writes the types of the properties, compiles and bundles the control. A development build, not minified | `out/controls/FlexLookup/` (`bundle.js`, `ControlManifest.xml`, `css/`, `strings/`), `FlexLookup/generated/ManifestTypes.d.ts` |
| `npm run build:release` | The same in production mode: a minified bundle | The same files |
| `npm run typecheck` | `pcf-scripts refreshTypes`, then `tsc --noEmit`: writes the types, then checks the TypeScript files of `FlexLookup/` without building | Only the types |
| `node scripts/build.mjs` | The clean release build of both packages (chapter 8) | `dist/FlexLookup_unmanaged.zip`, `dist/FlexLookup_managed.zip` |
| `python scripts/manifest.py` | Writes the manifest, both resx files and the solution version (3.2) | `FlexLookup/ControlManifest.Input.xml`, `FlexLookup/strings/*.resx`, `solution/src/Other/Solution.xml` |

### 2.4 Check your changes

```powershell
npm run typecheck
npm run build
```

`npm run typecheck` writes the types of the properties again from the manifest, then checks every TypeScript file of
`FlexLookup/` with the strict settings of `tsconfig.json`, without building. `npm run build` then checks the manifest
and builds the control into `out/controls/FlexLookup/` (2.3). Run both after every change, and after
`python scripts/manifest.py`.

Then try the change on a form in a development environment (2.5), with the checks of
[chapter 7](#7-testing-your-changes).

### 2.5 Try it in a development environment

Try each change on a real form in a development environment, never in production, with the unmanaged package
([Managed or unmanaged](../README.md#managed-or-unmanaged)). The first time, run `node scripts/build.mjs`, import
`dist/FlexLookup_unmanaged.zip` and select **Publish all customizations**
([Import the solution](../README.md#import-the-solution)). Then set up a test form ([7.1](#71-a-test-form)). For
each change:

1. **Edit** the code in `FlexLookup/`, or the table in `scripts/manifest.py` (then run it, 3.2).
2. **Check locally**: `npm run typecheck`, then `npm run build` (2.4).
3. **Raise the version** (2.6) and **build the packages**: `node scripts/build.mjs`.
4. **Import** `dist/FlexLookup_unmanaged.zip`, then select **Publish all customizations**. Only this command updates
   the control's registration, its list of settings: publishing a form doesn't.
5. **Wait, then reload.** After publishing, the app keeps the previous form and control definitions for a few
   minutes, and a page loaded right after can still run the old version. Reload after about 5 minutes before you
   judge a change.
6. **Try it** on the test form with the browser's developer tools open (chapter 10), and go through the checks of
   [7.2](#72-what-to-check) that concern the change. To check that the page runs your build, search all its sources
   (Ctrl+Shift+F in the developer tools) for a text you just changed.

### 2.6 The same-version rule

> Importing a package with the same version as the installed one doesn't replace the control's files: the old files
> stay, and your change seems to have no effect.

Raise the version for every build you import. `package.json` holds it, and the rest is written from it:

```powershell
npm version 1.0.26 --no-git-tag-version
python scripts/manifest.py
node scripts/build.mjs
```

* `npm version` writes the version into `package.json` and `package-lock.json`, without a Git commit or tag.
* `scripts/manifest.py` copies it into the manifest's `<control>` and `<resx>` elements and into `<Version>` in
  `solution/src/Other/Solution.xml`, with `.0` added (1.0.26.0). It stops on a version that isn't
  `major.minor.patch`.
* `scripts/build.mjs` refuses to build when the manifest or `Solution.xml` carries a version other than the one in
  `package.json`, and says "Run: python scripts/manifest.py".

## 3. PCF basics as used in FlexLookup

This chapter explains the parts of the Power Apps component framework that FlexLookup uses, and where each one appears
in the code. If you have built a PCF control before, skim 3.1.

### 3.1 Terms

| Term | Meaning |
| --- | --- |
| **Form** | The page that shows one record, with a **control** for each field. A **main form** fills the page; a **quick create form** opens in a side panel to create a record without leaving the current one. |
| **Lookup column** | A column that holds a reference to one row of another table. FlexLookup's columns all point to one table, the **lookup table**. |
| **Code component** | A control built with PCF: a TypeScript class that the platform creates and calls, compiled into `bundle.js`. FlexLookup is a **field control** (`control-type="standard"`): it sits on a column of a form and draws its own HTML. |
| **Manifest** | The XML file that describes a code component: its name, version, properties and files (3.2). |
| **Property** | A value the manifest declares. A **bound** property is connected to a column of the form's table; an **input** property holds what the maker enters in the form designer. The README and this guide call both settings. |
| **Context** | The object the platform passes to `init` and `updateView`: the properties (`context.parameters`), the user's settings, the Dataverse Web API (`context.webAPI`) and other services. |
| **View** | A saved query of a table (`savedquery`), in FetchXML, Dataverse's XML query language. A **lookup view** lists the records a lookup offers; the **Quick Find view** names the columns a search looks in. |
| **`Xrm`** | The client API of model-driven apps (`window.Xrm`). FlexLookup uses it only for what PCF doesn't offer (1.1). |

### 3.2 The manifest and `scripts/manifest.py`

The manifest, `FlexLookup/ControlManifest.Input.xml`, is the contract between the control and the platform: the form
designer reads it to show the settings, and the platform to know which files to load and which values to pass.
`scripts/manifest.py` writes it, both resx files and the solution version from one table of settings: change the
table, run `python scripts/manifest.py` (it prints "56 properties"), and never edit the generated files.

`FlexLookup/ControlManifest.Input.xml`, the `control` element:

```xml
<control namespace="KV" constructor="FlexLookup" version="1.0.26" display-name-key="ControlName" description-key="ControlDescription" control-type="standard">
```

`namespace` and `constructor` make the name `KV.FlexLookup`: the class that `index.ts` exports has the name given in
`constructor`, and the solution puts the publisher's prefix first, `kv_KV.FlexLookup`. `version` comes from
`package.json` (2.6); `display-name-key` and `description-key` are keys of the resx files (3.5). With
`control-type="standard"`, the control draws its own HTML into the `<div>` the platform gives it.

**The 56 properties** are of three kinds:

| Kind | Properties | Type | Usage |
| --- | --- | --- | --- |
| The lookup columns | `lookup1` to `lookup20` (*Lookup 1* to *Lookup 20*) | `Lookup.Simple` | `bound`; only `lookup1`, the field the control sits on, is required |
| Bound settings | `filterField` (*Filter by field*); `summary` (*Selections summary*) and `extraFilter` (*Extra filter*); `filterValue1` to `filterValue3` (*Filter value 1* to *3*) | `Lookup.Simple`; type group `text` (three text column types); type group `values` (17 column types, from lookups and choices to numbers and dates) | `bound` |
| Input settings | The other 30, from *Display mode* to *Option limit* | `Enum` (18), `SingleLine.Text` (8), `Whole.None` (3), `Multiple` (1) | `input` |

Each row of the table in `scripts/manifest.py` holds one setting: its name, its type (one that starts with `@` is a
type group), its display name and description in English and French, its choices and its default. `prop_xml` makes
`Lookup.Simple` properties and the names in `bound_settings` bound, the others input. The manifest names only keys
(`<name>_Name`, `<name>_Desc`, `<name>_<choice>`), whose texts go into the resx files. A choice's value is its
position in the list, from 0, and forms store that value: add choices at the end.

`FlexLookup/ControlManifest.Input.xml`, the `resources` element:

```xml
    <resources>
      <code path="index.ts" order="1" />
      <css path="css/flexlookup.css" order="1" />
      <resx path="strings/FlexLookup.1033.resx" version="1.0.26" />
      <resx path="strings/FlexLookup.1036.resx" version="1.0.26" />
    </resources>
```

`code` is the entry point: the build bundles `index.ts` and every module it imports into `bundle.js`. `css` is the
style sheet (3.6) and `resx` the setting texts (3.5). The next element, `feature-usage`, declares the platform features
the code uses: `Utility` (`context.utils`: metadata, privileges, the Advanced lookup dialog) and `WebAPI`
(`context.webAPI`). After a change of the manifest, `npm run build` writes the types again (3.4); in the environment,
a new or changed setting reaches the form designer after the import and **Publish all customizations**. Recipe
[9.2](#92-add-a-setting) adds a setting.

### 3.3 The lifecycle

The platform creates one instance of the class for each place the control appears on a form, and calls four methods.

`FlexLookup/index.ts`, `init`:

```ts
init(context: Context, notifyOutputChanged: () => void, _state: ComponentFramework.Dictionary, container: HTMLDivElement): void {
    this.context = context;
    this.notify = notifyOutputChanged;
    this.root = h("div", { class: "flx" });
    this.root.addEventListener("mouseenter", event => this.recheck(event));
    this.root.addEventListener("focusin", event => this.recheck(event));
    container.append(this.root);
}
```

`init` keeps the context and `notifyOutputChanged`, and puts the root element, `<div class="flx">`, into the
`container` the platform gives it. It reads no setting and draws nothing: the first `updateView`, which the platform
calls right after `init`, does both. When the pointer or the focus comes into the field, `recheck` redraws it if the
number of columns it may fill has changed (5.8), loads the field's data again after a failed attempt, and repeats a
failed filter check (5.7). The `state` parameter isn't used.

`FlexLookup/index.ts`, `updateView`:

```ts
updateView(context: Context): void {
    this.context = context;
    this.t = translator(context.userSettings?.languageId);
    const settings = readSettings(context.parameters, context.parameters.lookup1?.getViewId?.());
    if (settings.key !== this.settings?.key) this.reset(settings);
    this.settings = settings;
    this.read();
    this.reconcile();
    this.resync();
    this.watchParent();
    this.render();
}
```

The platform calls `updateView` whenever a setting, a bound column or the field's state changes; a form script that
sets a bound column with `setValue` redraws the control at once. `translator` picks the texts of the user's language
(3.5). `readSettings` reads every setting (4.3), with the view of *Lookup 1*'s field on the form (`getViewId`) as the
default *View*. When the settings changed, as on the first call, `reset` creates the view of the display mode and
starts loading the table's metadata, the view and the search columns (5.1). `read` reads the lookup columns,
`reconcile` confirms or drops a change the control is waiting for (both 3.4), `resync` writes the summary again
(5.10), `watchParent` follows *Filter by field* (5.7), and `render` passes a new `Model` to the view (4.2).

`FlexLookup/index.ts`, `getOutputs`:

```ts
getOutputs(): IOutputs {
    return this.summary === undefined ? this.pending?.outputs ?? {} : { ...this.pending?.outputs, summary: this.summary || undefined };
}
```

It returns the lookup columns of the change the control is waiting for and, once the summary is in use, its text.

`FlexLookup/index.ts`, `destroy`:

```ts
destroy(): void {
    this.destroyed = true;
    this.cancelPending();
    window.clearTimeout(this.retryTimer);
    this.view?.destroy();
    this.root.remove();
}
```

`destroyed` makes the asynchronous steps still running drop their results, and the view's `destroy` closes an open
list and stops its listeners. Forms keep a control in place, hidden, while the user switches form tabs, so that calls
nothing; leaving the form calls `destroy` on each copy of the control.

### 3.4 Bound properties and outputs

The platform passes each property in `context.parameters` with a `raw` value. The build writes their types into
`FlexLookup/generated/ManifestTypes.d.ts`: `IInputs` for what comes in, `IOutputs` for what can go back.

| Property type | `raw` |
| --- | --- |
| `Lookup.Simple` | An array with the column's record, `{ id, name, entityType }`, or `null` or an empty array when the column is empty |
| `Enum` | The value of the chosen choice, for example `"1"` |
| `Whole.None`, `SingleLine.Text`, `Multiple`, type group `text` | A number or a string, or `null` when blank |
| Type group `values` | What the column holds: a lookup array, an array of numbers for a multi-select choice, a boolean, a number, a date or a string |

A setting never filled in arrives as `null`, or not at all, so every read in `readSettings` has a fallback; choices go
through `pick`, which falls back to the first one. A lookup property also tells the control about its column:

| Member | Used for | Where |
| --- | --- | --- |
| `getTargetEntityType()` | The table *Lookup 1* points to, the lookup table; every other column must point to it | `readSettings` |
| `attributes.LogicalName` | Which settings are bound (*Lookup 1* to *Lookup N*, in order, without gaps), and the column's field on the form | `readSettings`, `limit`, `change` |
| `attributes.DisplayName` | The column's name in messages and the placeholder | `columnName` |
| `attributes.RequiredLevel` | Required columns: the field tells screen readers it's required | `render` |
| `attributes.Targets` | A column that can point to several tables is refused | `readSettings` |
| `security.readable`, `security.editable` | Column security: a masked chip, a read-only field or a refused change (5.9) | `read`, `readOnly`, `change` |

**A cleared column.** The bound settings (the lookups, *Filter value 1* to *3*, *Selections summary*, *Extra filter*)
receive empty values. An input setting bound to a column, such as *Maximum selections* bound to a whole number
column, never receives a cleared value: when that column is cleared, the form keeps passing the old value until the
record is reloaded.

**How the lookups are written back.** Every change goes through `change`, with the full new list of records:

1. A view reports an action (`pick`, `toggle`, `remove`, `clear` ...), and the controller works out the new list.
2. `change` refuses it when the field is read-only, when the list grows past the limit, when column security keeps the
   user from updating a column that would change or the *Selections summary* column, or when a *Lookup 2* to
   *Lookup 20* column that would change is locked on the form (5.9). Otherwise it spreads the records over the columns from *Lookup 1* on (`values`)
   and lists the columns that change (`outputs`); an empty array clears a column.
3. It keeps the change as `pending`, which the field shows at once, and calls `notifyOutputChanged`. The platform
   calls `getOutputs` and sets the columns on the form; the record's save writes them. `IOutputs` lists every bound
   property, but `getOutputs` only returns lookup columns and `summary` (5.10).
4. The platform calls `updateView` with the new values, and `reconcile` drops `pending`. If they don't come back
   within 5 seconds (`confirmWait`), or other values come back, the field shows what the columns hold and says "The
   change wasn't saved to the form. Check the selected records and try again." Values that match one of the 12 states
   before the change (`echoDepth`) count as late answers, and the control keeps waiting.

`FlexLookup/index.ts`, `change` (shortened):

```ts
const values = s.slots.map((_, i) => ordered[i]);
// ...
const outputs: IOutputs = {};
s.slots.forEach((slot, i) => {
    const value = values[i];
    if (this.pending?.outputs[slot] !== undefined || !sameReference(value, this.bound[i]) || !sameReference(value, prior[i])) {
        outputs[slot] = value ? [value] : [];
    }
});
```

### 3.5 Texts and languages

The control has texts in two places, for two jobs:

| | The resx files | `FlexLookup/strings.ts` |
| --- | --- | --- |
| Holds | The control's name and description; the setting names, descriptions and choices | Every text the field and its list show at run time |
| Read by | The form designer; the control, through `context.resources.getString` | The control |
| Languages | English, `FlexLookup.1033.resx`, and French, `FlexLookup.1036.resx`, written by `scripts/manifest.py` | English and French, in pairs, written by hand |

`FlexLookup/strings.ts`, an entry of `strings`, and `translator`:

```ts
    SelectFirst: ["Select {0} first.", "Sélectionnez d’abord {0}."],
// ...
export function translator(languageId: number | undefined): Translate {
    const french = languageId === 1036 || languageId === 3084 || languageId === 4108 || languageId === 2060 || languageId === 5132;
    return (key, ...args) => strings[key][french ? 1 : 0].replace(/\{(\d)\}/g, (_, i: string) => String(args[Number(i)] ?? ""));
}
```

`updateView` calls `translator` with the user's language. The five ids are French (France, Canada, Switzerland,
Belgium, Luxembourg); every other language gets English. `{0}` and `{1}` take the values passed with the key. `Key`,
the type of the keys, makes TypeScript reject an unknown key, and `satisfies Record<string, [string, string]>` makes
every entry carry both languages.

When a setting is wrong, `explain` in `index.ts` names it by its display name, from `getString("<property>_Name")` in
the user's language, or by the property name when `getString` returns nothing or the key. Only users who can change
forms get this detail ([Messages](../README.md#messages)). Recipe [9.3](#93-add-a-language) adds a language.

### 3.6 Styles

The look is in one file, `FlexLookup/css/flexlookup.css`, which the manifest declares (3.2). The platform loads it
with the control; the build copies it to `out/controls/FlexLookup/css/`.

**Class names.** Every class starts with `flx`, so that the control's rules and the app's don't style each other's
elements. The root element that `init` creates has the class `flx`; rules that must win over the app's styles are
scoped by it (`.flx .flx-input`), and a few use `!important`. Parts are `flx-<part>` (`flx-box`, `flx-chip`,
`flx-pop` ...), and states are extra classes on a part: `flx-readonly`, `flx-active` (open), `flx-sel` (selected),
`flx-off` (can't be picked). Ids come from `uniqueId` in `ui.ts`, so copies of the field never share one.

**Colours.** Each colour is a custom property with the default colour as fallback, for example
`background: var(--flx-bg, #f5f5f5)`. When the app has a theme, `applyTheme` in `ui.ts` sets the properties on the
root from its tokens (`--flx-bg` from `colorNeutralBackground3`, and so on), and ignores a value with `;`, `{` or `}`.

| Classes | For |
| --- | --- |
| `flx`; `flx-g`, `flx-font`, `flx-x`, `flx-img` | The root: font size, colour, box sizing, `[hidden]`. Glyphs: the app's "Dyn CRM Symbol" font when the page has it, otherwise SVG (`icon` in `ui.ts`) |
| `flx-box`, `flx-chip*`, `flx-btn`, `flx-plus`, `flx-inputrow`, `flx-input`, `flx-corner` | Lookup mode's field: chips, +N, the search row, the magnifier |
| `flx-pop`, `flx-head*`, `flx-scope*`, `flx-list`, `flx-row*`, `flx-cb`, `flx-msg`, `flx-foot`, `flx-cmd` | Lookup mode's list: heading, **All records** switch, rows, check boxes, messages, the strip with **New** |
| `flx-dd*`, `flx-lb`, `flx-opt*` | Dropdown: the box, its chevron and clear button, the options |
| `flx-group`, `flx-radio*`, `flx-check*`, `flx-label` | Radio buttons, or check boxes when the field holds several records |
| `flx-buttons`, `flx-tb`, `flx-link`, `flx-retry` | Buttons, and the **More...** and **Try again** links |
| `prefers-reduced-motion`, `forced-colors` media queries | No transitions when the user asks for less motion; system colours in contrast themes |

**The open lists.** Where the browser supports popovers, `flx-pop` (Lookup mode) and `flx-lb` (Dropdown) open in its
top layer (`showLayer` in `ui.ts`), so the form's scrolling areas can't cut them off. Their rule resets the browser's
popover styles (`inset`, `margin`, `border`, `padding`) and uses `position: fixed`; the views place them (6.4). Recipe
[9.4](#94-change-the-look) changes the look.

## 4. Architecture

FlexLookup is one controller class, two views and five helper modules, written in TypeScript with plain DOM calls. It
uses no UI framework and no runtime library: `package.json` lists development packages only, so the bundle holds
FlexLookup's own code. This chapter goes through the files one by one. [Chapter 5](#5-key-flows) follows the same code
flow by flow, and [chapter 6](#6-the-view-in-detail) looks at the views in detail.

### 4.1 Module map

The control is the eight TypeScript files in `FlexLookup/`, a style sheet and two resx files. The other files of the
repository are listed in [1.3](#13-repository-tour).

| File | Lines | Job | Depends on |
| --- | --- | --- | --- |
| `index.ts` | 933 | The controller, class `FlexLookup`: the lifecycle, the values of the lookup columns, what the field may do, every user action, the columns handed back to the form | All the modules below, `generated/ManifestTypes`; the PCF context and `window.Xrm` |
| `settings.ts` | 161 | `readSettings`: the properties as one `Settings` object, and the setup mistakes found without a request | `data.ts` (`guid`, `tokensIn` and other helpers), `strings.ts` (types), `generated/ManifestTypes` |
| `data.ts` | 659 | Every Dataverse request, the FetchXML it sends, the checks of a view, *FetchXML* and *Extra filter*, and the caches shared by the page | `strings.ts` (the `Detail` type); the `webAPI` and `utils` objects the controller passes in |
| `view.ts` | 70 | The contract between the controller and a view: `Model`, `Actions`, `View` and three helpers | Types from `data.ts`, `settings.ts` and `strings.ts` |
| `lookup.ts` | 1007 | `LookupView`: the Lookup mode | `view.ts`, `ui.ts`, `data.ts` (`matchRange`, `searchLength`, `needsRefining`), `strings.ts` (`ownPlaceholder`) |
| `choice.ts` | 628 | `ChoiceView`: the Dropdown, Radio buttons and Buttons modes | `view.ts`, `ui.ts`, types from `data.ts` and `settings.ts` |
| `ui.ts` | 235 | DOM helpers both views use: the element builder, icons, the theme, the list's layer and the watchers that keep it in place | Nothing |
| `strings.ts` | 175 | The texts shown at run time, in English and French | Nothing |
| `css/flexlookup.css` | 222 | The look of the four display modes, contrast themes included | The `--flx-*` properties that `applyTheme` sets |
| `strings/FlexLookup.1033.resx`, `strings/FlexLookup.1036.resx` | 507 each | Setting names, descriptions and choices for the form designer | Written by `scripts/manifest.py` |
| `ControlManifest.Input.xml` | 141 | The manifest: 56 properties, the resources and the features used | Written by `scripts/manifest.py` |

`generated/ManifestTypes.d.ts`, with the `IInputs` and `IOutputs` types, is written from the manifest by the build and
isn't committed ([3.4](#34-bound-properties-and-outputs)).

Who calls whom. An arrow goes from the caller to the module it calls:

```mermaid
flowchart TD
    Form["The form (PCF runtime)"] -->|"init, updateView, getOutputs, destroy"| Index["index.ts<br/>FlexLookup, the controller"]
    Index --> Xrm["window.Xrm<br/>form controls, dialogs"]
    Index -->|readSettings| Settings["settings.ts"]
    Index -->|"update, destroy"| Lookup["lookup.ts<br/>LookupView"]
    Index -->|"update, destroy"| Choice["choice.ts<br/>ChoiceView"]
    Lookup -->|Actions| Index
    Choice -->|Actions| Index
    Settings --> Data["data.ts<br/>requests, FetchXML, caches"]
    Index --> Data
    Lookup -->|"matchRange, searchLength, needsRefining"| Data
    Index --> Strings["strings.ts<br/>texts"]
    Lookup --> Strings
    Index --> UI["ui.ts<br/>DOM helpers"]
    Lookup --> UI
    Choice --> UI
    Data --> Dataverse[("Dataverse")]
```

`view.ts` is left out of the picture: the controller and both views take its types and helpers. Nothing imports
`index.ts`, and the two views never import each other.

**Why it is split this way.**

* **The controller decides, the views draw.** Every rule about what the field may do (read-only, the limit, **New**,
  **More...**, recent records) is worked out in `index.ts` and passed in the `Model`. The views build the field and
  handle the mouse and the keyboard, but send no request and change no column, so the rules are the same in all four
  display modes.
* **One contract.** The views know the controller only through `Actions`, and the controller knows its view only
  through `View` ([4.5](#45-viewts-the-view-interface)). `ChoiceView` serves three display modes with the same
  controller code as `LookupView`.
* **Requests in one place.** `data.ts` builds every query and sends the requests behind the lists, but knows nothing
  of the form or the field.

### 4.2 `index.ts`: the controller

**Purpose.** `index.ts` exports `FlexLookup`, the class the platform creates for each copy of the field. Its four
public methods are the lifecycle of [3.3](#33-the-lifecycle); everything else is private. The class reads the settings
([4.3](#43-settingsts-reading-the-settings)), creates the view of the display mode, reads the lookup columns on every
update, decides what the field may do, runs the user's actions and hands the changed columns to the form
([3.4](#34-bound-properties-and-outputs)).

**Outside the class.** The file starts with the types, helpers and constants the class uses.

| Name | What it is |
| --- | --- |
| `Pending` | A change waiting for the form: the new `values`, the `outputs` to hand over, up to 12 `previous` states and the `timer` of `confirmWait` |
| `Resolved` | What start-up found: the list's `Source` ([4.4](#44-datats-dataverse-requests)), the `viewId` for Advanced lookup, and `dialogSafe`, whether Advanced lookup can apply the filter with *Advanced lookup* = *Show, also when filtered* |
| `Scope`, `Recent` | The filter of the moment (token values, the *Filter by field* condition, the *Extra filter*); the recent records of one scope, with the time they were read |
| `Platform`, `Dialogs`, `FormControl` | The parts of `window.Xrm` the control uses |
| `platform`, `dialogs`, `lookupDialog`, `recentSource` | `window.Xrm`, `Xrm.Navigation.navigateTo`, `Xrm.Utility.lookupObjects` and `Xrm.WebApi.online`, each only when the page has it |
| `appId`, `canCustomize` | The app's id, for recent records, and whether the user may change forms (Write on `systemform`). Each is one promise for the whole page, asked again after a failure |
| `hiddenOnForm`, `lockedOnForm`, `bulkEdit` | Whether every control of a column on `Xrm.Page` is hidden, or disabled; whether the form is the bulk edit form |
| `tokenValue` | The value of the column bound to *Filter value 1*, *2* or *3* as a token value: a lookup's id, a multi-select choice's values, `1` or `0`, a number, a date with its behaviour, or text |
| `targetsOf`, `sameSlots` | The tables a lookup property points to; whether two lists of column values hold the same records |

| Constant | Value | Use |
| --- | --- | --- |
| `lookupTypes`, `typedLookups` | `[1, 6, 9]`, `[1, 9]` | Column types a *Filter column* may have (customer, lookup, owner); those for which **New** also passes the parent's table |
| `bulkEditForm` | `6` | The form type of the bulk edit form |
| `dialogOptions` | `{ target: 2, position: 1 }` | The `navigateTo` options of a form opened in a dialog |
| `recentLife` | `60000` | Recent records are read again after a minute |
| `confirmWait`, `echoDepth` | `5000`, `12` | The time the form has to pass a change back; the earlier states that count as late answers, not as outside changes |
| `checkTries` | `3` | Checks of a **New** or Advanced lookup record against a filter that keeps changing |
| `retryLimit`, `retryDelay` | `5`, `2000` | Retries of a failed start-up, after 2, 4, 8, 16 and 32 seconds |
| `mask` | `"********"` | The chip of a lookup column the user can't read |

**Instance state.** The fields of the class, by group:

| Group | Fields | Holds |
| --- | --- | --- |
| Platform | `context`, `notify`, `root`, `t`, `theme` | The latest context, `notifyOutputChanged`, the root `div.flx`, the texts of the user's language, the theme applied last |
| Settings and start-up | `settings`, `view`, `resolving`, `resolved`, `retryTimer`, `failures`, `typeahead`, `typeaheadRequested` | The settings and their view; the start-up promise and its `Resolved`; the retries; the environment's search settings |
| The form's values | `bound`, `badValue`, `unreadable`, `bulk`, `parent`, `where`, `whereRaw`, `whereIssue` | One value per bound lookup column; whether one isn't a record of the lookup table; how many columns the user can't read; the bulk edit form; the *Filter by field* record; the *Extra filter* parsed, as typed, and its mistake |
| Changes | `pending`, `unconfirmed`, `shownLimit`, `summary`, `summaryDue` | The `Pending` change; a change the form didn't confirm in time; the limit the view shows; the summary text, and whether it waits for chip texts |
| Messages | `message`, `problem`, `issue`, `rejected`, `customizer` | The note under the field; a setup mistake that a request found, and the *Extra filter* text Dataverse refused; whether the user can customize forms (`null` while asking) |
| Filter check | `lastParent`, `due`, `unchecked`, `checkId` | The *Filter by field* id seen last; a check that waits for the field to be editable; the parent whose check failed; the number of the latest check |
| Caches | `extras`, `requested`, `recentRows`, `createAllowed` | Chip texts by record id, and the ids being read; the `Recent` records; whether the user can create records of the lookup table |
| Guards | `busy`, `destroyed` | A **New** or Advanced lookup dialog is open; the control is gone |

**Start-up: `reset`, `source` and `resolve`.** The first `updateView`, and any later one whose settings differ, calls
`reset`. It destroys the old view, creates `LookupView` or `ChoiceView`, forgets everything loaded and, unless a
setting is wrong, starts `source`. In Lookup mode, when *Search from* or *Search delay (ms)* is left to the
environment, it also reads the environment's search settings, once (`typeaheadSettings`). `source` keeps the start-up promise in `resolving`; every search, recent
list and check waits for it.

`resolve` reads the lookup table's metadata once, with every column the settings name (*Chip text columns*, *Row
details*, the columns of *FetchXML*, *Search columns* and *Filter column*), and checks them: each must be a column of
the table, each search column a text column, and *Filter column* a lookup to the table of *Filter by field*. It then
takes the *FetchXML*, or the view that `pickView` chooses: *View*; else the view of the field on the form; and when the
form's view can't be used, the table's default lookup view. The search columns are *Search columns*, or in Lookup mode
those of the Quick Find view (`quickFind`). The row details are *Row details*, or the columns of the view or *FetchXML*
without the id and the primary name.

A `SettingsError` means a setting is wrong: the field turns read-only with a setup message, and nothing is retried.
Any other failure, such as a lost connection, is retried after 2, 4, 8, 16 and 32 seconds:

`FlexLookup/index.ts`, `source` (about lines 541–544):

```ts
this.resolving = undefined;
if (this.failures >= retryLimit) return;
this.retryTimer = window.setTimeout(() => void this.source().catch(() => undefined), retryDelay * 2 ** this.failures);
this.failures++;
```

Pointing at the field or moving the focus into it tries again at once, also after the last retry (`recheck`).

**Drawing: `render`.** `render` is the only caller of `view.update`. It applies the theme and the text direction to the
root, works out the rules and builds the `Model` ([4.5](#45-viewts-the-view-interface)):

* `readOnly`: no settings, a problem (`fault`, below), a lookup column the user can't read, a control the form
  disables (`context.mode.isControlDisabled`), or no lookup column the user may edit.
* `limit`: *Maximum selections*, from 1 to the number of lookup columns. With *Hidden lookup columns* = *Stop at the
  first hidden one*, it also stops before the first hidden *Lookup 2* to *Lookup 20* column on the record's form
  ([5.8](#58-maximum-selections-and-hidden-lookup-columns)).
* `single`: the field works as a single lookup when it has one lookup column, or a limit of 1 and at most one record.
  The model's `max` is then 1, and a pick replaces the record.
* `canCreate`, `canAdvanced`, `recent`: **New**, Advanced lookup from **More...** (Dropdown, Radio buttons and Buttons
  only) and recent records. Each needs an editable field that isn't blocked, and its setting. **New** also needs the
  right to create records. Advanced lookup and recent records need an app that isn't offline; Advanced lookup also a
  dialog that can apply the field's filters (`dialogReady`), recent records the page's `Xrm.WebApi.online`. **New**
  and Advanced lookup need room for one more record, unless the field takes one record, where the new one replaces it.
* `blocked`: with *When the filter is empty* = *Show no records*, *Filter by field* or a token of *FetchXML* is empty.
  The field then lists nothing and says what to fill in first (`blockedText`).

With *Chip text columns*, `hydrate` then asks, in one request, for the chip texts of the selected records it hasn't
seen yet (`loadExtras`).

**Lists: `search`, `checked` and `recent`.** `search` waits for `source`, returns no rows while the field is blocked,
and runs `findRecords` through `checked`. When Dataverse refuses a list query (`isBadQuery`), `checked` makes the field
read-only with the setup message and quotes the first sentence of Dataverse's answer, at most 200 characters. To name
the setting at fault when the field has an *Extra filter*, it runs the query once more without it, and blames
*Extra filter* unless the query fails the same way without it. Otherwise it blames *FetchXML*, or *View*. A new
*Extra filter* text clears the problem (`rejected`, in `read`). A failure that no longer concerns the field (the
control is gone, or the settings or the *Extra filter* changed) goes back to the caller untouched.

`recent` keeps the recent records of one scope for a minute. `loadRecent` asks the platform for the records the user
opened recently in the app (`recentIds`), leaves out the record the form shows, and reads the others through the list's
own query with `findByIds`, so the view, *FetchXML* and the filters apply to them too ([5.4](#54-recent-records)).

**Changing the selection.** `pick`, `toggle`, `add` (the records of **New** and Advanced lookup), `dropUnmatched` and
the view's `remove` and `clear` all end in `change`, with the whole new list of records.
[3.4](#34-bound-properties-and-outputs) shows `change` and the way back through `getOutputs`. When the form passes the
values back, `reconcile` decides what became of the change.

`FlexLookup/index.ts`, `reconcile` (about lines 763–778):

```ts
private reconcile(): void {
    if (this.unconfirmed && sameSlots(this.bound, this.unconfirmed)) {
        this.unconfirmed = undefined;
        if (this.message === this.t("HostChanged")) this.message = undefined;
    }
    const pending = this.pending;
    if (!pending) return;
    const incoming = this.bound;
    if (this.readOnly || this.settings!.slots.every((slot, i) => pending.outputs[slot] === undefined || sameReference(incoming[i], pending.values[i]))) {
        this.cancelPending();
    } else if (!incoming.every((value, i) =>
        sameReference(value, pending.values[i]) || pending.previous.some(snapshot => sameReference(value, snapshot[i])))) {
        this.cancelPending();
        this.message = this.t("HostChanged");
    }
}
```

* The changed columns hold their new values, or the field turned read-only: the change is done and `pending` goes.
* A column holds a value that is neither its new value nor one of the `previous` states: something else changed the
  columns, such as a form script. The change is dropped with "The change wasn't saved to the form. Check the selected
  records and try again."
* Otherwise the form is still passing older values, and the wait goes on, for at most `confirmWait`. When the timer
  drops the change, its values stay in `unconfirmed`, and the note goes if they still arrive.

`add` fills the free places in order and says "2 of 3 added." when not all records fit. When the field has a filter,
`addMatching` first reads the new records through the list's query (`findByIds`), so **New** and Advanced lookup can't
add a record the filter leaves out; if the filter changes during that check, it checks again, up to `checkTries` times
([5.5](#55-new-records), [5.6](#56-more-and-advanced-lookup)). `summarize` works out the *Selections summary* text
with each change, and `resync` keeps it in step with outside changes once the field has written it
([5.10](#510-the-selections-summary)).

**Filters.** `scope` gathers what narrows the list: the token values (`tokens`), the *Filter by field* condition
(`parentCondition`) and the *Extra filter*. `scoped` puts them into the `Source` and fills the tokens of *FetchXML*
(`fillTokens`). The model's `source` is the scope and the blocked state as JSON text, so the views can tell when to
load again.
`watchParent` follows *Filter by field*: with *When the filter changes* = *Remove selections that don't match*,
`dropUnmatched` asks which selected records have another parent (`mismatched`) and removes them. When that check fails,
the note says "The selected records couldn't be checked against this field's filter. Check them before you save.", and
the check runs again the next time the pointer or the focus comes into the field ([5.7](#57-filters)).

**Dialogs and forms.**

* `open` opens a selected record (*Chip click*): in a dialog with `Xrm.Navigation.navigateTo`, after which it forgets
  the record's chip text so it is read again, or with `context.navigation.openForm`, in the same or a new window.
* `create` runs **New**: the quick create form, the main form in a dialog, or a new window (*New*). It passes the typed
  text as the primary name to a quick create form, and the *Filter by field* record as the value of *Filter column*.
* `advanced` opens Advanced lookup, in single-pick mode when only one place is free. A filter goes through
  `Xrm.Utility.lookupObjects`, because the framework's `LookupOptions` type has no `filters`.
* `exclusive` runs `create` and `advanced` one at a time (`busy`) and turns a failure into a note.

**Problems and notes.**

* `fault` returns the first problem, in this order: a setup mistake found by `readSettings`, one found by a request
  (`problem`), a column value that isn't a record of the lookup table ("A saved value doesn't belong to this table.
  Contact your administrator."), a wrong *Extra filter*, and the bulk edit form ("This field can't be changed for
  several records at once. Open each record to change it."). Any of them makes the field read-only.
* `explain` words a problem. Only users who can customize forms read which setting is wrong and why
  ([3.5](#35-texts-and-languages)). While `canCustomize` is still asking, the note stays empty, so its text doesn't
  change under the user's eyes.
* `note` shows a note. A text already shown is removed and shown again, so that a screen reader reads it again.
  `dismiss` removes the note, or only a given one.

**Functions by job.**

| Job | Functions |
| --- | --- |
| Lifecycle | `init`, `updateView`, `getOutputs`, `destroy`, `reset`, `recheck` |
| Reading the form | `read`, `toReference`, `tokens`, `emptyToken`, `record`, `onPageForm`, `columnName` |
| What the field may do | `fault`, `readOnly`, `blocked`, `blockedText`, `limit`, `single`, `canCreate`, `filtered`, `dialogReady`, `advancedFilter` |
| Start-up | `source`, `resolve`, `pickView`, `pointsToParent` |
| Drawing | `render`, `text`, `explain`, `hydrate` |
| Lists | `search`, `checked`, `scope`, `scoped`, `parentCondition`, `recent`, `loadRecent` |
| Changing the selection | `refs`, `reference`, `pick`, `toggle`, `add`, `change`, `reconcile`, `cancelPending`, `summarize`, `resync` |
| Filters | `watchParent`, `dropUnmatched`, `addMatching` |
| Dialogs and forms | `open`, `create`, `advanced`, `exclusive` |
| Notes | `note`, `dismiss` |

**Design reasons.**

* **`updateView` stays cheap.** It runs at every change on the form. `readSettings` is string work and the other steps
  compare values. A request starts only the first time and when the settings change (`reset`), for chip texts not seen
  yet (`hydrate`), when *Filter by field* changes with *Remove selections that don't match* (`dropUnmatched`), and once
  per page to learn whether the user can customize forms (`explain`, only while a setup problem shows).
* **Late answers can't overwrite newer state.** After each `await`, the code checks that the control still exists
  (`destroyed`) and has the same settings (`settings.key`). `source` also compares its promise with `resolving`,
  `dropUnmatched` its number with `checkId`, `checked` the *Extra filter* text, and `addMatching` the scope.
* **Few requests.** The start-up requests are shared by the page ([4.4](#44-datats-dataverse-requests)); chip texts,
  recent records and the right to create records are kept once read (`extras`, `recentRows`, `createAllowed`).
* **What can't be known isn't written.** A lookup column the user can't read looks empty to the control, so a pick
  could land in it and overwrite its value. Such a column, a value that isn't a record of the lookup table and any setup
  problem therefore make the whole field read-only.

### 4.3 `settings.ts`: reading the settings

**Purpose.** `readSettings(p, formViewId)` turns the control's properties into one `Settings` object. The controller
calls it on every `updateView`, so it sends no request and never throws. A setup mistake comes back in `problem` (the
short message, `BadBinding` or `BadSettings`) and `issue` (the setting at fault, and a `Detail` that words the reason,
[4.9](#49-stringsts-runtime-texts)). `formViewId` is the view of the field on the form, used when *View* is blank.

| `Settings` field | From |
| --- | --- |
| `slots` | `lookup1` to the last bound Lookup property |
| `table` | The table *Lookup 1*'s column points to, the lookup table |
| `viewId` | *View*, or the view of the field on the form when *View* is blank |
| `fetchXml`, `tokens` | *FetchXML*, and the tokens it uses |
| `mode` | *Display mode* |
| `chipColumns`, `brackets`, `separator` | *Chip text columns*, *Chip text format*, *Chip text separator* |
| `rowColumns`, `collapse` | *Row details*, *+N* |
| `checkboxes`, `searchRow`, `cornerSearch` | *Checkboxes*, *Search row*, *Magnifier* |
| `listHeader`, `placeholder`, `openOnClick`, `recent` | *List header*, *Placeholder*, *Open list on click*, *Recent records* |
| `minChars`, `delay` | *Search from*, *Search delay (ms)*; `undefined` when left to the environment |
| `searchColumns`, `match` | *Search columns*, *Match* |
| `filterColumn` | *Filter column*, kept only while *Filter by field* is bound |
| `clearOnFilter`, `emptyFilterShowsNone` | *When the filter changes*, *When the filter is empty* |
| `newButton`, `advanced`, `chipClick`, `showIcon` | *New*, *Advanced lookup*, *Chip click*, *Table icons* |
| `layout`, `optionLimit`, `stopAtHidden` | *Layout*, *Option limit* (100 when blank), *Hidden lookup columns* |
| `key` | Everything above and the names of the bound columns, as one JSON text |
| `problem`, `issue` | The first setup mistake found |

*Maximum selections* and the values of *Filter by field*, *Filter value 1* to *Filter value 3*, *Extra filter* and
*Selections summary* are not in `Settings`. They can change while the record is open, so the controller reads them on
each update (`limit`, `read`, `tokens`, `summarize`), and a new value doesn't start the field over. `readSettings` only
checks that the bindings they need exist.

**Helpers.** `pick` takes a choice by its position ([3.4](#34-bound-properties-and-outputs)). `parseList` splits a
column list at commas or semicolons, lower-case and without repeats; `columns` refuses a list that is too long or holds
a name that isn't a logical name, and `listIssue` says why. `separatorOf` spaces *Chip text separator* (" - " when
blank, ", " inside brackets), and `whole` rounds a number into its range.

**The checks.** After filling the object, `readSettings` looks for mistakes.

`FlexLookup/settings.ts`, `readSettings` (about lines 141–160, shortened):

```ts
const fail = (problem: Key, setting: string, why: Detail) => {
    settings.problem = problem;
    settings.issue = { setting, why };
};
if (gap >= 0) fail("BadBinding", slots[gap], t => gap < count - 1 ? t("Gap", count) : t("NotBound"));
else if (same >= 0) fail("BadBinding", slots[same], t => t("SameColumn", listed[same] ?? "", listed.indexOf(listed[same]) + 1));
// ...
else if (!chipColumns) fail("BadSettings", "chipColumns", listIssue(p.chipColumns?.raw, 5));
// ...
else if (!!filterColumn !== filterBound) fail("BadSettings", filterColumn ? "filterField" : "filterColumn", t => t("FilterPair"));
settings.key = JSON.stringify([settings, names.slice(0, count)]);
return settings;
```

The first mistake wins, so a note names one setting at a time. The bindings come first: *Lookup 1* to *Lookup 20* must
be bound in order without gaps, each to another column, each column pointing to one table, the same as *Lookup 1*'s.
Then come the forms of the other values: the column lists, *View* and *FetchXML* not both, the view id, the tokens of
*FetchXML* (only `{value1}` to `{value3}`, `{currentuser}` and `{recordid}`, and `{value1}` only with *Filter value 1*
bound, and so on), and *Filter by field* together with *Filter column*. What needs the metadata or the view, such as
whether a column exists or a view is active, is checked later by `resolve` ([4.2](#42-indexts-the-controller)) and
`data.ts` ([4.4](#44-datats-dataverse-requests)).

**The key.** The last lines turn the settings and the names of the bound columns into one text, `key`. `updateView`
compares it with the last one: the same key keeps the view and all it has loaded, a new one calls `reset`. The views
compare it too, as part of `modelKey` ([4.5](#45-viewts-the-view-interface)).

**When you add a setting** ([9.2](#92-add-a-setting)): `pick` maps a choice by its position, so the options listed in a
`pick` call must keep the order of the choice's values in `scripts/manifest.py`.

### 4.4 `data.ts`: Dataverse requests

**Purpose.** `data.ts` holds the Dataverse requests behind the lists (the table's metadata, views, the environment's
lookup settings, records and recent records), the FetchXML they carry, the checks of a view, of *FetchXML* and of
*Extra filter*, and the caches. Its request functions take the PCF `webAPI` (`Api`) or `utils` (`Utils`) object, or
for `recentIds` the app's `Xrm.WebApi.online`, as their first argument, and keep no reference to a control.
[Appendix B](#appendix-b-web-api-requests) lists the requests one by one, with the few platform calls that `index.ts`
makes itself.

**Types.** A `Row` is a record of a list: its lower-case `id`, `name`, `details` (the lines under the name) and `extra`
(the values of *Chip text columns*). A `Table` holds what `loadTable` learned: the logical name, the id and primary name
columns, the singular and plural names, whether quick create is on, the icon, and for each column read its type, its
target tables and whether it may be secured. A `Source` holds all a list query needs: the table, the query of the view
or *FetchXML*, the search columns, the detail and chip columns, the *Filter by field* condition, the *Extra filter* and
*Match*. `Page` and `Result` carry paging, `TokenValue` the value of a token, and `SettingsError` the setting at fault
with a `Detail`.

| Function | Request | Used by |
| --- | --- | --- |
| `loadTable(utils, name, columns)` | `getEntityMetadata` for the table and the columns the settings name | `resolve`, `quickFind` |
| `loadView(api, table, id)` | The view (`savedquery`): `fetchxml`, `layoutxml`, `returnedtypecode`, `statecode` | `pickView` |
| `defaultView(api, table)` | The table's active default lookup view (`querytype` 64) | `pickView` |
| `quickFind(api, utils, table)` | The table's Quick Find view (`querytype` 4), the default one first | `resolve`, in Lookup mode with *Search columns* blank |
| `typeaheadSettings(api)` | `organization`: `lookupcharactercountbeforeresolve` and `lookupresolvedelayms` (2 and 250 when missing or out of range) | `reset` |
| `findRecords(api, source, term, page, count)` | A page of the list, 25 rows unless `count` says otherwise | `search` |
| `findByIds(api, source, ids)` | The given records, through the list's own query and filters | `loadRecent`, `addMatching` |
| `recentIds(source, appId, table)` | `GetRecentItems` through `Xrm.WebApi.online.execute`: the table's records opened recently in the app, newest first | `loadRecent` |
| `loadExtras(api, table, columns, ids)` | The chip text columns of the given records | `hydrate` |
| `mismatched(api, table, filter, ids)` | The *Filter column* of the given records | `dropUnmatched` |

**Caches.** Module-level maps keep what doesn't change while a page is open. Every copy of the field on the page shares
them, so copies with the same settings share their start-up requests. `cached(cache, key, load)` stores the promise,
not the answer, so callers that ask at the same time share one request, and removes it when it fails, so the next call
tries again. It keeps `tables` (by table and columns), `views` (by table and id), `defaultViews` and `quickFinds` (by
table); `typeahead` is one promise. `extras` keeps the chip texts by table, record and columns for 5 minutes
(`extrasLife`). `loadExtras` asks for all the missing records in one request, and `forgetExtras` empties a table's
entries after a record was opened in a dialog, where it may have changed.

**The list query.**

`FlexLookup/data.ts`, `buildFetch` (about lines 489–521, shortened):

```ts
function buildFetch(source: Source, options: { term?: string; ids?: string[]; page?: Page; count: number }): string {
    const doc = parse(source.xml);
    const fetch = doc.documentElement;
    const entity = entityOf(doc, source.table.name);
    for (const name of ["savedqueryid", "top", "page", "count", "paging-cookie", "returntotalrecordcount"]) fetch.removeAttribute(name);
    fetch.setAttribute("count", String(options.count));
    fetch.setAttribute("page", String(options.page?.number ?? 1));
    if (options.page?.cookie) fetch.setAttribute("paging-cookie", options.page.cookie);
    // ...
    if (source.filter) {
        add(add(entity, "filter", { type: "and" }), "condition", { attribute: source.filter.column, operator: "eq", value: source.filter.value });
    }
    if (source.where) entity.append(doc.importNode(parse(source.where).documentElement, true));
    if (options.ids) {
        const condition = add(add(entity, "filter", { type: "and" }), "condition", { attribute: id, operator: "in" });
        for (const value of options.ids) add(condition, "value", {}).textContent = value;
    }
    if (options.term) searchFilters(entity, source.search, options.term, source.match ?? "begins");
    return new XMLSerializer().serializeToString(fetch);
}
```

* It starts from the query of the view or of *FetchXML* and replaces its paging with its own: a `top` or `count` in
  *FetchXML* is ignored.
* In the lines left out, it adds the id, the primary name, the chip text columns and the row details it needs, unless
  the query asks for all columns; a row detail of a linked table (`alias.column`) must already be in the query. When
  the query has no order, it sorts by the primary name. It then adds an order on the id, so the order is the same on
  every page, unless the query has one already or sorts inside a `link-entity`.
* It adds the *Filter by field* condition, the *Extra filter*, the ids (`in`) and the search filter, each as a
  `<filter>` of its own.

No typed text goes into the query as raw XML: `add` and `textContent` build elements and attributes, and
`XMLSerializer` escapes them, so what the user types can't change the query's structure.

**Search conditions.** `searchFilters` builds the search filter for *Match*:

* *Begins with*: one `or` filter, marked `isquickfindfields="1"`, with a condition on each search column, `like` unless
  the Quick Find view says otherwise: the text followed by `%`.
* *Contains*: the same, with `%` before the text too.
* *All words*: the text's first five words (`searchWords`). The quick find filter takes the whole text or the longest
  word without a leading `*`; a second filter needs the whole text, or each other word in one of the columns.

`likePattern` turns `*` into `%`, so users can type their own wildcard, escapes `[`, `%` and `_`, and removes
characters XML can't hold (`xmlText`); text made of wildcards only gives no condition. `searchLength` tells the view
how many typed characters count toward *Search from* (with *All words*, the longest word), and `matchRange` finds the
part of a name the list shows in bold.

With *Search columns* blank, Lookup mode searches the columns of the table's Quick Find view: its conditions with the
value `{0}` (`findColumns`). Text columns are searched as they are. Lookup, customer, owner, choice, state and status
columns are searched through their name column (`<column>name`), because a `like` on the column itself fails. Other
types, such as numbers and dates, are left out. When no column is left, the primary name is searched.

**Paging.** `findRecords` sends `buildFetch`'s query with `retrieveMultipleRecords` and returns the rows with the next
`Page`, if any. There is a next page when Dataverse says so (`@Microsoft.Dynamics.CRM.morerecords`), or, when the
answer doesn't say, when the page came back full. The next page carries the paging cookie when Dataverse returns one;
without a cookie, paging stops at 50,000 rows (`simplePageLimit`). `rowsOf` keeps one row per record, because a query
that joins other tables can return a record several times; the views then read on (`pageRun`,
[4.5](#45-viewts-the-view-interface)).

**Tokens and filters.**

* `tokensIn` lists the tokens of *FetchXML*. `fillTokens` puts their values into the conditions, in a `value` attribute
  or a `<value>` element. Text is escaped for the `like`, begins-with and ends-with operators; a multi-select choice
  becomes one `<value>` per choice, which needs the token alone in its value; a date takes the form the column's
  behaviour needs (`tokenText`).
* A condition whose token is empty counts as true (`assumeTrue`): it is removed, and so is an `or` filter that holds it,
  or a filter it leaves empty.
* `filterOf` checks the *Extra filter*: one `<filter>` holding only `filter`, `condition` and `value` elements, on the
  lookup table's own columns (no `entityname`, no `valueof`). A filter without conditions counts as none. `fetchView`
  checks *FetchXML*: one `<fetch>` with one `<entity>` on the lookup table and no totals.
* `dialogFilter` builds the `<filter>` that Advanced lookup gets: the top-level filters of *FetchXML*, the *Filter by
  field* condition and the *Extra filter*. It returns `null` when the *FetchXML* links tables or compares columns, and
  `undefined` when there is nothing to filter.

**Errors.** `loadView` turns a view id that doesn't exist (`notFound`, `0x80040217`) into "no view has the ID {0}.",
and refuses a view of another table, an inactive view, and a view whose query or layout can't be read. `isBadQuery`
recognises four codes that mean Dataverse refused the query (`badQueryCodes`), and `needsRefining` a search that
matches too many records (`refineCodes`, or a `QuickFindQueryRecordLimit` message); the Lookup mode then asks for more
characters.

**Design reasons.** One request serves many records: `byIds` and `buildFetch` put all the ids in one `in` condition.
The settings' text is checked before use, and only what Dataverse returns is judged: `mismatched` drops only the
records it reads back with another parent, so a selected record the query doesn't return, such as one the user may not
read, stays.

### 4.5 `view.ts`: the view interface

**Purpose.** `view.ts` is the contract between the controller and the two views. The controller builds a `Model` and
calls `update`; the view calls `Actions`. Nothing else passes between them.

`FlexLookup/view.ts`, `Actions` and `View` (about lines 35–52):

```ts
export interface Actions {
    search(term: string, page?: Page, count?: number): Promise<Result>;
    recent(): Promise<Row[]>;
    text(row: Row): string;
    pick(row: Row): void;
    toggle(row: Row): void;
    remove(index: number): void;
    clear(): void;
    open(index: number, newWindow: boolean): void;
    create(term: string): Promise<void>;
    advanced(): Promise<void>;
    dismiss(): void;
}

export interface View {
    update(model: Model): void;
    destroy(): void;
}
```

The controller's `actions` object maps each action to its private method of the same name, except `remove(index)` and
`clear()`, which call `change` with the record left out, or with no record. `text(row)` returns a row's chip text.

**The model.**

| Field | Holds |
| --- | --- |
| `settings` | The `Settings` ([4.3](#43-settingsts-reading-the-settings)) |
| `items` | The selected records as `Item`s: `ref` and `text`, the chip text. A column the user can't read is an item with an empty id and the text `********` |
| `max` | 1 when the field works as a single lookup, else the number of lookup columns |
| `limit` | How many records the field takes now (*Maximum selections*, *Hidden lookup columns*) |
| `min` | How many records are required: the position of the last required lookup column |
| `readOnly` | Whether the field can be changed |
| `label`, `column` | The field's label on the form, else the column's name; the display name of *Lookup 1*'s column |
| `plural` | The lookup table's plural name, or its singular name when it has none |
| `minChars`, `delay` | *Search from* and *Search delay (ms)*, or the environment's values |
| `canCreate`, `canAdvanced`, `recent` | Whether **New**, Advanced lookup from **More...** and recent records are offered |
| `blocked` | While the filter shows no records, the text to show instead |
| `source` | A key of the records offered; it changes when a filter changes |
| `message`, `dismissable` | The note under the field; whether it has **Dismiss** |
| `rtl`, `table`, `iconVector`, `t` | Right-to-left text, the lookup table, its icon, and the translator ([4.9](#49-stringsts-runtime-texts)) |

**The helpers.**

`FlexLookup/view.ts`, `modelKey` (about lines 56–61):

```ts
export function modelKey(model: Model): string {
    return JSON.stringify([
        model.settings.key, model.items.map(item => [item.ref.id, item.text]), model.max, model.limit, model.min, model.readOnly,
        model.label, model.column, model.plural, model.canCreate, model.canAdvanced, model.recent, model.blocked, model.source, model.message, model.dismissable, model.rtl, model.iconVector,
    ]);
}
```

* `modelKey` is what a view compares to skip a redraw. `update` runs after every `updateView`, and most changes on a
  form don't concern the field. The fields left out of the key (`minChars`, `delay`, `table`, `t`) never call for a
  redraw: the views keep the latest model and read them when they need them.
* `pageRun` (10) is the most pages a view reads in a row while they bring no new record.
* `selectedText` gives "2 of 4 selected", or "5 selected" when the field holds more than its limit. The Lookup mode
  shows it in the heading of a list with check boxes, and both views announce it when a full field refuses a tick.
* `sameRow` tells whether a selected record and a row of a list are the same record.

### 4.6 `lookup.ts`: the Lookup mode

**Purpose.** `LookupView` draws *Display mode* = *Lookup*: the field with its chips and search box, and the list that
opens below or above it. It follows the platform's own lookup in sizes, colours, texts and keys
([6.1](#61-matching-the-native-lookup)). At 1008 lines it is the largest file; chapter 6 goes through its behaviour.

| Part | Elements | Made |
| --- | --- | --- |
| The field | `div.flx-box`, with `div.flx-line` (the chips `ul.flx-chips`, **+N** `button.flx-plus` and the corner magnifier `button.flx-corner`) and the search row `div.flx-inputrow` (`input.flx-input` with `role="combobox"`, and `button.flx-search`) | Once, with the view; the corner magnifier when first needed |
| A chip | `li.flx-chip`: the table icon (*Table icons*), `div.flx-chip-link` (`role="link"`, `data-id`) and `button.flx-chip-del` | For each record, and kept while it shows the same |
| The note | `div.flx-note` (`role="alert"`); a note that isn't a setup problem sits in `div.flx-notes` with **Dismiss** | When the message changes |
| The list | `div.flx-pop`: the heading `div.flx-head`, then `div.flx-results` with the rows `ul.flx-list` (`role="tree"`, rows `li.flx-row`) and the strip `ul.flx-foot` with **New** and **More...** | Each time the list opens; the strip stays while the list is open |
| Announcements | Two `div.flx-sr` with `role="status"`: `status` for records added and removed, `found` for what the list holds | Once |

**State.** The list's `state` (type `State`) says what the open list shows:

| `state` | The list shows |
| --- | --- |
| `""` | Nothing: the list is closed |
| `type` | "Type to search or press Enter to browse" |
| `loading`, `recalling` | "Loading...", for a search or for the recent records |
| `results`, `recent` | Rows: the records found, or the recent records under "Recent" and the table's plural name |
| `none` | "No records found.", or "No records found. Create a new record." when **New** is offered |
| `refine` | "Too many records match. Type more characters to narrow the search." |
| `error` | "Records couldn't be loaded. Try again." |
| `blocked` | The model's `blocked` text, such as "Select {0} first." |

The view also keeps the latest `model` and its `key`; the open list (`pop`, `list`, `listeners`); the text searched
and typed (`term`, `typed`); the rows, the next page and the recent records (`rows`, `next`, `recents`); the number of
the latest query (`request`), the search delay (`timer`) and the paging state (`loadingMore`, `failedMore`); the chips
(`kept`) and **+N**
(`expanded`); the list's side (`down`); and the guards described below.

**Redraws keep the elements.**

`FlexLookup/lookup.ts`, `update` (about lines 96–111):

```ts
update(model: Model): void {
    const key = modelKey(model), last = this.model;
    this.model = model;
    if (key === this.key) return;
    this.key = key;
    const rescoped = !!last && last.source !== model.source, reshaped = !!last && (last.max > 1) !== (model.max > 1);
    if (rescoped) this.recents = undefined;
    if (!model.items.length) this.expanded = false;
    const inside = !!this.pop?.contains(document.activeElement);
    if (model.readOnly || reshaped || (this.multi && !this.checks && this.full)) this.close();
    this.render();
    if (this.pop) this.refreshRows();
    else if (inside) this.home(!this.acting);
    const follow = !!last && this.multi && !this.checks && (this.listed || this.state === "none") && ids(last) !== ids(model);
    if (this.pop && (rescoped || follow)) this.requery();
}
```

`update` closes the list when the field turned read-only, switched between one and several records, or filled up
without *Checkboxes*. It queries again when the records offered changed (`source`), or when the selection changed in a
list that hides the selected records. `render` doesn't rebuild the field: `arrange(parent, children)` puts the wanted
children in order and moves only those out of place, and `chip` reuses a kept chip while its key (text, label,
read-only state, icon) is the same. The focus, the caret and the typed text therefore stay put through a redraw, and a
chip that keeps its record keeps its element. Clicks and keys find their record by the chip's `data-id` (`at`), never
by its position ([6.6](#66-redraws-and-scrolling)).

**Searching.** Typing calls `search(term)`. Below *Search from* characters (counted by `searchLength`), no search runs:
an open list keeps what it shows, unless it is loading; otherwise the prompt shows. An empty box shows the recent records again, or the prompt.
Otherwise the list says "Loading..." and `query` runs after *Search delay (ms)*. `browse` (Enter in an empty box, the
search button) queries at once.

* Each query takes a new number (`request`). An answer whose number is no longer the latest, or that arrives after
  the list closed, is dropped.
* A page that brings no new row, because its records repeat or are selected records the list hides, is followed by
  the next one, up to `pageRun` pages, as in `distinct` ([4.7](#47-choicets-dropdown-radio-buttons-and-buttons)). When
  none of them brings a row, the list asks for more characters (`refine`).
* `more` loads the next page when the list is scrolled to its end or can't scroll yet. `stuck` shows **More...** in the
  strip when scrolling can't load it: after a page failed, or while the list is too short to scroll.
* `appendRows` builds the rows: the name with the typed text in bold (`matchRange`), the row details (the one that
  matches the typed text first, the others from the second on behind a button, `details`), the table icon, and with
  *Checkboxes* = *On* a check box.

**Recent records.** `warm` reads them when the pointer or the focus enters the field, so they are ready for the click.
`recall` shows them: at most 10 (`recentMax`), and without the selected records unless check boxes show. With none to
show, the click falls back to the prompt, or to all records with *Open list on click* = *On*. The switch in the heading
goes from one list to the other: **All records** over recent records, **Recent records** over the results, where it
shows only while there are recent records to show (`syncScope`).

**Opening and placing the list.** `open` puts the list right after the field's box, shows it as a popover
(`showLayer`) and starts the watchers of `ui.ts` ([4.8](#48-uits-shared-helpers)). `place` chooses the side when the
list opens: below while the field's top is in the upper half of the window, else above, unless that side has less room
than `leastSpace` (131 pixels: the heading, one row and the strip) and the other has more. It keeps that side while
the list is open, unless the room there drops below `leastSpace`. The list is as wide as the field, at least 350 pixels
but no wider than the window, and lines up with the field's start edge, or with its end edge when the start doesn't fit
([6.4](#64-positioning-the-list)).

**Keyboard and focus.**

* `loop` keeps Tab inside the field and its open list. While the list is open, the box and the list carry
  `data-tabster`, so that the form's keyboard library leaves Tab to the control
  ([6.3](#63-focus-and-the-forms-keyboard-library)).
* `navKey`, `chipKey` and `rowKey` handle the keys of the search box, the chips and the rows
  ([6.2](#62-keyboard)). `swallow` ignores a held Enter or Space after it picked a row.
* `act` marks what the user's own action does. A focus move it causes may scroll into view (`home`); a focus move after
  an outside change doesn't, so the form doesn't jump back to the field.
* `lateOpen` opens the list after a click in the search box only if the focus is still in the field and no list opened
  in the meantime. With `watchText`, typed text stays in the box until a press outside the field drops it. With
  *Search row* = *On hover* or *On click*, `holdRow` keeps the search row (`flx-hold`) while a press outside the field
  completes, so whatever is under the pointer doesn't move before the click lands.

`say` empties the `status` region and fills it 30 ms later, so the same text is read again; `found` holds what the list
shows, such as "25 items found. More items may load when bottom of list is reached." ([6.5](#65-accessibility)).

### 4.7 `choice.ts`: Dropdown, Radio buttons and Buttons

**Purpose.** `ChoiceView` draws *Display mode* = *Dropdown*, *Radio buttons* and *Buttons*: the records of the view or
*FetchXML*, up to *Option limit*, shown like a choice field. The three modes share one class because loading, the
entries, the note, the focus and the announcements are the same; `render` builds the body with `dropdown`, `radios`
or `buttons`. When the field takes several records (`max` above 1), the options become check boxes or toggle buttons.

**Loading the options.** When `update` gets a new `source`, such as another filter, it drops the options and loads
them again. Radio buttons and Buttons load at once, because they show every option. The Dropdown loads when its list
opens (`openList`): closed, it shows only the selected records, which the form passes in. The `request` number drops
an answer that belongs to an older `source`. Under Radio buttons and Buttons, "Loading..." shows only when loading
takes more than 300 ms (`slow`).

`FlexLookup/choice.ts`, `distinct` (about lines 148–158):

```ts
private async distinct(id: number, limit: number, start: Page | undefined, rows: Map<string, Row>): Promise<{ rows: Row[]; more: boolean; next?: Page } | undefined> {
    let page = start;
    for (let pages = 0; rows.size < limit && pages < pageRun; pages++) {
        const result = await this.actions.search("", page, limit + 1);
        if (id !== this.request || this.destroyed) return undefined;
        for (const row of result.rows) if (!rows.has(row.id)) rows.set(row.id, row);
        page = result.next;
        if (!page) break;
    }
    return { rows: [...rows.values()], more: rows.size > limit || !!page, next: page };
}
```

* `distinct` asks for one row more than *Option limit*, with no search text, so the answer tells whether there are
  more records. It reads on while pages bring repeats, up to `pageRun` pages.
* When the list came out shorter than *Option limit* while pages remain, `fill` keeps the next `page`, and **More...**
  loads the rest in place (`extend`). Otherwise **More...** opens Advanced lookup, when the model allows it
  ([5.6](#56-more-and-advanced-lookup)).
* A failed load shows "Records couldn't be loaded." with **Try again** (`retry`).

**The entries.** `entries` lists the options in order. A selected record that isn't among the loaded options, because
it lies past *Option limit* or outside the filter, is pinned first with its chip text, so it can always be seen and
cleared. When a field that takes several records is full, the options not selected are disabled, and a screen reader
hears "4 of 4 selected" when the user picks one (`selectedText`). **More...** comes last. A Dropdown for one record starts with `---`, which
clears it (`single`); Radio buttons for one record add "None" before **More...**.

| Mode | Built by | One record | Several records |
| --- | --- | --- | --- |
| *Dropdown* | `dropdown`, `createTrigger`, `openList`, `renderList`, `dropdownKey` | `button.flx-dd-btn` with `role="combobox"`, and a `div.flx-lb` with `role="listbox"` whose options show a check mark | The same list with check boxes; the box shows the selected records' texts, separated by commas |
| *Radio buttons* | `radios` | `input type="radio"` in a `role="radiogroup"`, with "None" | `input type="checkbox"` in a `role="group"` |
| *Buttons* | `buttons`, `radioKey` | Buttons with `role="radio"` and `aria-checked`: the arrow keys move and pick, Delete clears, a click on the selected button clears it | Toggle buttons with `aria-pressed` |

The Dropdown's box shows a clear button whenever the field holds a record and can be changed. The focus stays on its
button: `aria-activedescendant` names the active option, and `dropdownKey` handles the arrows, Home, End, Page Up and
Page Down (10 options), Enter, Space, Escape, Alt+Up and Tab, and type-ahead: letters typed less than half a second
apart add up (`typeAhead`, [6.2](#62-keyboard)). `place` opens the list below when the list, or 300 pixels of it, fits
there, or when there is at least as much room below as above; the list is as wide as the field, and at least 160
pixels ([6.4](#64-positioning-the-list)).

**Focus after a redraw.** Radio buttons and Buttons are built again at each redraw; the Dropdown keeps its button.
`render` notes what had the focus, by its `data-key`, and gives it back to the element with the same key, else to the
first option that **More...** added, the same position, or the first element. It scrolls that element into view only if
the one that had the focus was on screen (`onScreen`), so an outside change doesn't pull the form back to the field.
When nothing can take the focus yet, `keepFocus` tries again at a later redraw, until the next press of the pointer
([6.6](#66-redraws-and-scrolling)).

### 4.8 `ui.ts`: shared helpers

**Purpose.** The DOM helpers both views use. The module keeps no state of a field, only page-wide details: whether the
icon font has loaded (`symbolFont`), the table icons that failed to load (`brokenIcons`) and the id counter (`made`).

| Export | Does |
| --- | --- |
| `h(tag, props, ...children)` | Builds an element. A `false` or `undefined` property or child is left out, so a view can write conditions inline; `class` sets `className`; text goes in as text, never as HTML |
| `attrs(el, values)` | Sets the attributes that changed, and removes those set to `undefined` |
| `uniqueId(kind)` | Ids `flx-<scope>-<kind><n>`. The counter alone would repeat in a second copy of the bundle on the page; the random scope keeps the ids and radio group names of such copies apart |
| `icon(name, cls)`, `hasSymbolFont()` | A glyph of the platform's icon font, "Dyn CRM Symbol", once the page has loaded it; until then the same shape as SVG |
| `fluentIcon(path, cls, size)`, `fluentPaths` | The SVG icons of the choice modes: chevron, dismiss and check marks |
| `tableIcon(table, vector)` | The table's own icon (`/WebResources/<IconVectorName>`), else the glyph for accounts, contacts, teams or any other table. A name with `..` or unexpected characters isn't used, and an icon that fails to load falls back to the glyph |
| `applyTheme(el, theme)` | Copies the app's theme colours into the `--flx-*` properties ([3.6](#36-styles)) |
| `showLayer(el)`, `hideLayer(el)` | Show and hide a list as a popover (below) |
| `trackLayer(layer, place, close, inside, focusInside)` | Closes a list on a press or a focus move outside it, or when the window loses the focus; places it again on scrolling and resizing |
| `follow(anchor, place, signal)` | Calls `place` when the field moves or changes size |
| `watchVisible(target, hidden, signal)` | Calls `hidden` when the field leaves the view or is hidden |
| `onScreen(el)` | Whether part of an element is visible |
| `ownTab` | The `data-tabster` value that leaves Tab to the control ([6.3](#63-focus-and-the-forms-keyboard-library)) |

The views build every element with `h`, and their icons with `icon`, `fluentIcon` and `tableIcon`.

`FlexLookup/ui.ts`, `showLayer` and `hideLayer` (about lines 159–167):

```ts
export function showLayer(el: HTMLElement): void {
    if (typeof el.showPopover !== "function") return;
    el.popover = "manual";
    if (!el.matches(":popover-open")) el.showPopover();
}

export function hideLayer(el: HTMLElement): void {
    if (typeof el.hidePopover === "function" && el.matches(":popover-open")) el.hidePopover();
}
```

An open list stays inside the control's root, next to its field, so the view's `destroy` removes it with everything
else. As a manual popover it is drawn in the browser's top layer, above the form, where no scrolling area of the form
can cut it off. A browser without popovers still gets a fixed list with a high `z-index` from the style sheet.

**The watchers.** `follow` shrinks the root of an `IntersectionObserver` to the field's own rectangle, so the browser
reports the first pixel the field moves, and a `ResizeObserver` reports size changes; nothing runs while the field
stays still. `watchVisible` watches the field against the viewport. `trackLayer` registers its listeners with one
`AbortController` and returns it: closing the list aborts it, which removes every listener at once, and stops `follow`
and `watchVisible`, which use the same signal.

### 4.9 `strings.ts`: runtime texts

**Purpose.** The 88 texts the field shows at run time, each a pair of an English and a French text, and the
`translator` that picks one ([3.5](#35-texts-and-languages)). The setting names and descriptions of the form designer
are in the resx files instead. [Messages](../README.md#messages) in the README lists what users and makers can read.

`FlexLookup/strings.ts`, the types and `ownPlaceholder` (about lines 161–170):

```ts
export type Key = keyof typeof strings;
export type Translate = (key: Key, ...args: (string | number)[]) => string;
export type Detail = (t: Translate) => string;

const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export function ownPlaceholder(text: string): boolean {
    const key = fold(text);
    return strings.SelectOrSearch.some(own => fold(own) === key);
}
```

* `Key` is the name of a text, so TypeScript rejects a name that doesn't exist. `Translate` is the function the
  controller and the views call as `t`, with the values for `{0}` and `{1}`.
* `Detail` is a reason worded only when it is shown. `readSettings` and `data.ts` have no translator: an `Issue` or a
  `SettingsError` carries a `Detail`, and `explain` calls it with the user's `t`.
* `ownPlaceholder` tells whether *Placeholder* is "Select or search options" in either language, compared without
  accents, case or extra spaces (`fold`). The field then shows that text in each user's language.

| Group | Texts | Used by |
| --- | --- | --- |
| The field and the list | 47, from `Empty` ("---") to `NoName` ("(No name)"): prompts, counts, labels for screen readers, **New**, **More...**, **Try again**, **Dismiss** | The views and `selectedText`; `index.ts` for `NoName`, `NoRecords`, `SearchError`, `SelectFirst`, `SaveFirst` and the partial adds |
| Setup problems | 30: the short messages `BadBinding` and `BadSettings`, `Problem` ("{0}: {1}"), and 27 reasons from `NotBound` to `Rejected` | `readSettings`, `data.ts`, and in `index.ts` `resolve`, `pickView`, `checked` and `explain` |
| Other notes under the field | 11, from `BadValue` to `NotChecked` | `index.ts` |

Counts have their own texts where French needs them: `SelectedOne` ("1 sur 4 sélectionné") and `PartAddedOne` serve
counts of 0 and 1, where English uses the same words. Recipe [9.3](#93-add-a-language) adds a language.

## 5. Key flows

This chapter follows the code through the situations that matter. Each section names the functions involved, so you
can read along in the source: the controller in `FlexLookup/index.ts` ([4.2](#42-indexts-the-controller)), the views
in `FlexLookup/lookup.ts` ([4.6](#46-lookupts-the-lookup-mode)) and `FlexLookup/choice.ts`
([4.7](#47-choicets-dropdown-radio-buttons-and-buttons)), and the requests in `FlexLookup/data.ts`
([4.4](#44-datats-dataverse-requests)). [Appendix B](#appendix-b-web-api-requests) lists every request.

### 5.1 Opening a record

The platform calls `init` once, then `updateView` with the record's values ([3.3](#33-the-lifecycle) shows both).
`init` only makes the root, `div.flx`, and listens for `mouseenter` and `focusin` on it (`recheck`, 5.7 and 5.8). On
the first `updateView`:

1. **Settings.** `readSettings` ([4.3](#43-settingsts-reading-the-settings)) reads and checks the settings and the
   bound lookup columns, without a request. Its `key` holds them all: a new key means new settings.
2. **Reset.** `reset` makes the view for *Display mode*, a `LookupView` for *Lookup* and a `ChoiceView` for the other
   modes, and forgets what was kept for earlier settings. Unless the settings have a problem, it starts `source()`. In
   Lookup mode, with *Search from* = *Default* or *Search delay (ms)* blank, it also reads the environment's lookup
   settings (`typeaheadSettings`).
3. **Values.** `read` turns the lookup columns into `bound`, one reference or `undefined` per column, and reads the
   *Extra filter* and the parent in *Filter by field* (5.7).
4. **First draw.** `render` builds the `Model` ([4.5](#45-viewts-the-view-interface)) and calls `view.update`. The
   chips show at once, since a lookup value carries the record's name.
5. **Resolve.** `resolve` reads the table and its query (table below), checks the column names of the settings
   against the table, and picks the search columns and the row details. `render` then draws again: the table's icon
   and plural name are known, and **New** and **More...** can show. With *Chip text columns*, `hydrate` then reads
   those columns for the selected records and draws again.

| Request | Function (`data.ts`) | When |
| --- | --- | --- |
| The table's metadata, with the columns the settings name (`utils.getEntityMetadata`) | `loadTable` | Always |
| The view (`savedquery` by id): *View*, or else the field's view on the form | `loadView` | Without *FetchXML*; with it, only in the choice modes with *Advanced lookup* = *Show, also when filtered* (5.6) |
| The default lookup view (`savedquery`, `querytype` 64, `isdefault`) | `defaultView` | No view is named, or the form's view can't be used |
| The Quick Find view (`savedquery`, `querytype` 4) | `quickFind` | Lookup mode, *Search columns* blank |
| `organization`: `lookupcharactercountbeforeresolve`, `lookupresolvedelayms` | `typeaheadSettings` | Lookup mode, *Search from* = *Default* or *Search delay (ms)* blank |
| The chip text columns of the selected records, by id | `loadExtras` | *Chip text columns* set |

`data.ts` keeps each answer for the page (`cached`), so the copies of the field on a form share them, and drops a
request that failed. Chip text is kept 5 minutes per record. Radio buttons and Buttons then load their options (5.6);
the Dropdown waits until its list first opens. Lookup mode reads no records until the pointer or the focus comes into
the field, which reads the recent records (5.4), or the list opens.

**When something fails.**

| Failure | What happens |
| --- | --- |
| A setting that can't work: found by `readSettings`, or a `SettingsError` from `resolve` (a column the table doesn't have, a view that is inactive or of another table, FetchXML that isn't one `<fetch>` with one `<entity>` on the table) | The field is read-only with "A FlexLookup setting is not valid. ..." or "Bind Lookup 1 to Lookup 20 in order, ..." (5.9). People who can change forms also see which setting and why (`explain`, `canCustomize`). No retry. |
| Any other failure of `resolve` (network, server) | Nothing shows until the list loads: Lookup mode then says "Records couldn't be loaded. Try again.", the other modes "Records couldn't be loaded." with **Try again**. `source` tries again after 2, 4, 8, 16 and 32 seconds, then stops. The pointer or the focus coming into the field (`recheck`) and the next load of the list start it again. |
| `loadExtras` fails | The chips keep the names; the next draw asks again. |

**Leaving the record.** While the user switches form tabs, the form keeps the control in place, hidden, and an open
list closes ([6.4](#64-positioning-the-list)). Leaving the form calls `destroy`: a pending change and the retry timer
are cancelled, and the view goes.

### 5.2 Searching

![Typing "co" in a Lookup field](images/lookup-search.png)

*Typing "co": the table's plural name as heading, the typed letters in bold, a row detail under each name, **New**.*

Only Lookup mode searches; the choice modes list the first records of the query (5.6).

1. The search box's `input` listener (`wire`) trims the text and calls the view's `search`. While the list is open,
   typing that leaves the trimmed text as it was, a space at the end for example, does nothing.
2. `search` decides what the list shows until the records come: the blocked message (5.7); for an empty text, the
   recent records (5.4) or the prompt; for a text too short, the prompt; otherwise "Loading...", and a timer of
   *Search delay (ms)*. `cancel` clears the timer and raises `request`, so each keystroke restarts the wait and an
   older answer is dropped.
3. The timer calls `query(false)`, which calls `actions.search(term, page)`, the controller's `search`. It waits for
   `source()` (5.1), returns no rows while the field is blocked (5.7), and runs `findRecords` through `checked`.
4. `findRecords` builds the FetchXML (`buildFetch`) and sends it with `webAPI.retrieveMultipleRecords` as
   `?fetchXml=...`, 25 records a page.
5. The view takes the answer only if it is still the last request, the list is still open and the view isn't
   destroyed. `appendRows` draws the rows, with the typed letters in bold (`matchRange`); a row detail that matches
   moves to the first line under the name.

**How much to type.** `minChars` and `delay` come from *Search from* and *Search delay (ms)*, or from the environment:
`typeaheadSettings` takes 1 to 10 characters and 250 to 5000 ms, and uses 2 and 250 otherwise. A shorter text shows
"Type to search or press Enter to browse" while the list is closed or loading; an open list keeps what it shows. What
counts depends on *Match* (`searchLength`): the whole text for *Begins with*, the longest word for *All words*, the
text without `*` for *Contains*. The magnifier searches the typed text whatever its length (`find`).

**Browsing.** Enter in an empty search box, the magnifier with nothing typed, and a click with *Open list on click* =
*On* when no recent records show (5.4) call `browse`: the same query without a search filter, sent at once.

**The query.** `buildFetch` starts from the view's or the *FetchXML* query and:

* removes `savedqueryid`, `top`, `page`, `count`, `paging-cookie` and `returntotalrecordcount` from `<fetch>`, and sets
  `count`, `page` and the paging cookie itself;
* adds the id, the primary name, the chip text columns and the row details, unless the query has `<all-attributes>`;
* sorts by the primary name when the query has no sort, and adds the id as the last sort unless the query already sorts
  on it or sorts on a linked table;
* adds the *Filter by field* condition and the *Extra filter* (5.7);
* adds the search (`searchFilters`): a `<filter type="or" isquickfindfields="1">` with a `like` condition per search
  column.

The search columns are *Search columns*, or the find columns of the table's Quick Find view (`quickFind`). Web API
FetchXML refuses `like` on a lookup, choice, number or date column, so `quickFind` searches lookup, customer, owner,
choice, state and status columns by their name column (`<column>name`) and leaves the others, such as number and date
columns, out. With no column left, it searches the primary name.

| *Match* | Conditions for "alex acm" |
| --- | --- |
| *Begins with* (default) | A search column `like 'alex acm%'` |
| *All words* | Two filters, both needed: a column like `'alex acm%'` or `'alex%'`, and a column like `'alex acm%'` or `'acm%'`. The longest word goes in the first filter; at most 5 words count |
| *Contains* | A search column `like '%alex acm%'` |

`*` in the text is a wildcard; `%`, `_` and `[` are escaped, and characters XML can't hold are dropped
(`likePattern`). Text made only of `*` doesn't search.

**Paging.** `findRecords` returns a next page while Dataverse says there are more records
(`@Microsoft.Dynamics.CRM.morerecords`), with its paging cookie; without a cookie it stops at 50,000 rows. The view
asks for the next page when the list is scrolled to within 4 px of its end (`more`), when the keyboard reaches one of
the last three rows (`focusRow`), and by itself while the rows don't fill the list. A page can bring no row to show:
without checkboxes the selected records are left out (`shown`), and a query can return a record once per linked row.
`query` then reads up to 10 pages (`pageRun`) before it gives up.

**What the list says** (`caption`; screen readers hear it through `found`, 6.5):

| Message | When |
| --- | --- |
| "Type to search or press Enter to browse" | The list opened on a click, or the text is too short |
| "Loading..." | A query or the recent records are on their way |
| "No records found." | Nothing matches; "No records found. Create a new record." while **New** shows |
| "Too many records match. Type more characters to narrow the search." | Dataverse refused a search this broad (`needsRefining`), or 10 pages in a row brought no row to show |
| "Records couldn't be loaded. Try again." | The query failed |
| "Couldn't load more records. Select More... to try again." | A next page failed: the message ends the rows, and **More...** shows in the strip |
| "Select *column* first.", "Save the record first." | The field is blocked (5.7) |

**A query Dataverse rejects.** `checked` knows the error codes of a query Dataverse can't run (`isBadQuery`:
`0x80041102`, `0x80041103`, `0x80041108`, `0x80041120`). When the field has an *Extra filter*, it runs the query once
more without it to find the culprit. It then makes the field read-only with a setting problem on *Extra filter*,
*FetchXML* or *View*, quoting Dataverse's first sentence: "Dataverse rejected the query: ...". A problem blamed on
*Extra filter* ends when a script sets another filter (`rejected`). An answer that arrives after the settings or the
*Extra filter* changed blames nothing (`stale`).

### 5.3 Picking and removing

Every change of the selection goes through `change` in the controller ([3.4](#34-bound-properties-and-outputs)
explains how it writes the columns).

| User action | View | Controller |
| --- | --- | --- |
| Click, Enter or Space on a row | `choose` → `pick` (*Checkboxes* = *Off*) or `toggle` (*On*) | `pick` or `toggle` |
| Enter in the search box | `choose` on the first row of search results; with checkboxes, only when it isn't ticked | `pick` or `toggle` |
| × on a chip, Backspace or Delete on a chip | `remove` | `change` without the record (`actions.remove`) |
| An option in Dropdown, Radio buttons or Buttons | `choose`, `commit`, the inputs' `change` and the buttons' `click` | `pick`, `toggle`, or `change` with no record (`actions.clear`) |
| **Clear selection**, `---` or **None**, Delete or Backspace on Buttons for one record | Their `click` listeners, `commit`, `radioKey` | `change` with no record (`actions.clear`) |
| **New**, Advanced lookup | | `add` (5.5, 5.6) |

**`pick` and `toggle`.** `pick` first checks that the limit is still the one the view drew (`shownLimit`); if not, it
only draws again (5.8). In a field that holds one record (`single`), the new record replaces the old one; otherwise it
is added at the end, unless it is there already or the field is full. `toggle` removes a selected record and picks any
other. `reference` keeps the row's chip text, so the new chip shows it at once.

**`change`** refuses the change when the field is read-only, when a growing selection would pass the limit, or when a
column it needs is locked (5.9); the limit never refuses a removal. It spreads the records over the lookup columns in
order, so removing a record moves the later ones up, keeps the change in `pending`, updates the summary (5.10), draws
from the pending values at once and calls `notifyOutputChanged`:

```mermaid
sequenceDiagram
    participant U as User
    participant V as LookupView
    participant C as FlexLookup (index.ts)
    participant F as Form (platform)
    U->>V: click on a row
    V->>C: actions.pick(row)
    C->>C: pick, then change: checks, outputs, pending
    C->>V: update(model): the chip shows
    C->>F: notifyOutputChanged()
    F->>C: getOutputs()
    C-->>F: the changed lookup columns (and the summary)
    F->>C: updateView(context) with the new values
    C->>C: read, then reconcile: the values came back, pending ends
    C->>V: update(model): nothing changes on screen
```

**Waiting for the form.** The form can apply the outputs late, in steps, or not at all. On every `updateView`,
`reconcile` compares the values that come in with the pending ones:

* Every column written holds its new value, or the field has turned read-only: the change is done.
* A value is neither the pending one nor one of the last 12 states (`previous`): something else changed the field. The
  change is dropped, the field shows what the form holds, and the note says "The change wasn't saved to the form.
  Check the selected records and try again."
* Anything else is a late answer to an earlier change, and `reconcile` waits. After 5 seconds without an answer
  (`confirmWait`), the field goes back to the form's values with the same note, which goes away if the values still
  arrive (`unconfirmed`).

The control writes nothing when a record opens: a saved selection with a gap, or with one record twice, shows without
them, and the first change writes the columns in order.

**What the user sees.** Without checkboxes, a pick closes the list and clears the typed text, and the focus goes to
the search box, or to the chip in a field that holds one record. With checkboxes, the list stays open and its heading
counts the selected records (`refreshRows`). Screen readers hear "*text* added" or "Removed *text* record" when the
change went through, and "4 of 4 selected" for a tick a full field refuses (`selectedText`). A change refused with a
note closes the list, so that the note shows.

![Checkboxes On](images/lookup-checkboxes.png)

*Checkboxes On: the ticked records stay in the list, the heading counts them, and "+1" stands for a chip off the line.*

**Opening a selected record.** A click on a chip, or Enter on it, calls `open` with *Chip click*: `openForm` in the
same window or a new one, or `Xrm.Navigation.navigateTo` in a dialog (`target: 2`). Ctrl, Shift or Cmd, and the middle
button, open a new window. When the dialog closes, the chip's text is read again and the cached recent records are
dropped. A failure says "The record couldn't be opened." With *Nothing*, the chips are plain text.

### 5.4 Recent records

![The recent records list](images/lookup-recent.png)

*A click in the empty field: "Recent Clients", the **All records** switch, the recent records and **New**.*

With *Recent records* = *Show*, the default, a click in the empty search box first lists the records the user opened
recently in the app.

1. **Ahead of the click.** When the pointer or the focus comes into the field, `warm` asks the controller for them
   (`actions.recent`), so they are often there before the click. The answer also decides whether the full list offers
   the **Recent records** switch (`syncScope`).
2. **The click.** A click in the search box with nothing typed calls `start`, then `recall`: "Loading...", then the
   rows (`showRecents`), headed "Recent *plural name*" by default, with the **All records** switch (`heading`).
3. **The controller.** `recent` keeps the answer for 60 seconds for the same settings and filters (`recentLife`).
   `loadRecent` reads the app's id (`getCurrentAppProperties`) and calls `GetRecentItems` with
   `Xrm.WebApi.online.execute` (`recentIds`), which gives the records of the table, newest first. It leaves out the
   record the form shows, and reads the others with the field's query and filters (`findByIds`), so a record they
   leave out doesn't come back.
4. **The view** leaves out the selected records, unless *Checkboxes* = *On*, and shows at most 10 (`recentMax`). With
   none left, it shows the prompt, or every record with *Open list on click* = *On*.

**All records** lists every record (`browse`); over the full list, **Recent records** goes back (`recall`), unless *List
header* = `none` leaves it without a heading. Enter in the empty search box lists every record, and deleting the typed
text shows the recent records again (`search`). **New** and a chip opened in a dialog drop the cached answer.

The recent records aren't offered when the field is read-only, blocked or offline, when the page has no
`Xrm.WebApi.online.execute` (`Model.recent`), or when the field has no search row (a field that holds its one record,
or a full one without checkboxes). When the app's id can't be read, the list falls back as with no recent records.

### 5.5 New records

**New** is in the strip at the bottom of the Lookup mode's list. It shows while `Model.canCreate` is true: the field
isn't read-only or blocked, it has room (`room`: a free column, or a field that holds one record, where a new record
replaces the old one), *New* isn't *Hide* or *Hide, and no strip at the bottom of the list*, the table is resolved,
and the user may create records of the table (`hasEntityPrivilege(table, 1, 0)`).

A click calls `createRecord` in the view: it takes the typed text, clears it, closes the list and calls
`actions.create(term)`; once that is done, the focus comes back to the field. The controller's `create` runs in
`exclusive`, which ignores a second **New** or Advanced lookup while one is open, and says "The new record form
couldn't be opened." when it fails.

| *New* | What opens |
| --- | --- |
| *Default*, *Quick create form* | The quick create form (`openForm` with `useQuickCreateForm`) when the table has one (`IsQuickCreateEnabled`), otherwise the main form in a dialog |
| *Main form in a dialog* | `Xrm.Navigation.navigateTo` with `pageType: "entityrecord"`, in a dialog (`target: 2`); a new window where the page has no `navigateTo` |
| *New window* | `openForm` with `openInNewWindow` |

The form opens with `data`: with the quick create form, the typed text, up to 100 characters, as the primary name; and
with a parent in *Filter by field*, the parent in *Filter column* (its id and name, and its table for a customer or
owner column or one that can point to several tables).

The quick create form and the dialog give back the saved record (`savedEntityReference`), and `addMatching` adds it:
at once in a field without filters, otherwise after `findByIds` has checked it against the filters as they are when
the check returns, checking again if they changed meanwhile. A record that doesn't match is left out with "Records
that don't match this field's filter weren't added." When the check fails, the note says "The new record was saved,
but it couldn't be checked against this field's filter, so it wasn't added. Search for it to add it." A new window
gives nothing back, so nothing is added.

### 5.6 More... and Advanced lookup

**Lookup mode** has no Advanced lookup. Its **More...** (`button.flx-load`, in the strip) shows only when a next page
exists that scrolling can't reach (`stuck`): the last page failed, or the rows don't fill the list. It reads the next
page (`query(true)`).

**Dropdown, Radio buttons and Buttons** list at most *Option limit* records (1 to 200, 100 when blank):

1. `load` calls `fill`, and `distinct` calls `actions.search("", page, limit + 1)` page after page, up to 10 pages,
   until it has *Option limit* different records. One record more than the limit tells whether there are more
   (`more`).
2. `entries` lists the selected records the options don't include first, then the options, then **More...** when there
   are more records and Advanced lookup can open (`canAdvanced`) or the list is still short of the limit (`page`).
3. **More...** (`moreRecords`): while the list is short, `extend` reads the next pages into it, up to *Option limit*;
   once it is full, `actions.advanced()` opens Advanced lookup.

![Radio buttons with three lookup columns](images/checklist.png)

*Radio buttons with three lookup columns: check boxes, and a selected record past the option limit, listed first.*

**Advanced lookup** (`advanced` in `index.ts`) opens the platform's lookup dialog. `Model.canAdvanced` offers it
outside Lookup mode while the field isn't read-only or blocked, has room, is online, *Advanced lookup* isn't *Hide*,
and the dialog can apply the field's filters (`dialogReady`):

* Without filters, `context.utils.lookupObjects` opens on the field's view (`viewId`).
* *FetchXML*, a parent in *Filter by field* or an *Extra filter* filter the field: with *Show*, there is no Advanced
  lookup then. With *Show, also when filtered*, `dialogFilter` builds one `<filter>` from the query's own top-level
  filters (tokens filled), the parent condition and the *Extra filter*, and `Xrm.Utility.lookupObjects` opens with it
  (`filters`, `disableMru`). A query with `link-entity`, or a condition with `entityname` or `valueof`, can't be passed
  (`dialogSafe`): no Advanced lookup. With *FetchXML*, the dialog opens on the field's lookup view, the one `pickView`
  finds (the view set for the field on the form, else the table's default lookup view), with the query's filters, so
  it can't show records that view leaves out, such as inactive ones.
* `allowMultiSelect` is set only when more than one record still fits.

`addMatching` checks the picks against the filters when there are any (5.5), then `add` keeps them. In a field that
holds one record, the first pick replaces it. Otherwise as many as fit are added, records already there are skipped,
and "2 of 3 added." says that some didn't fit. A failure says "Advanced lookup couldn't be opened."; a check that
fails, "Records couldn't be loaded. Try again."

### 5.7 Filters

| Setting | How it narrows the records | Code |
| --- | --- | --- |
| *View* or *FetchXML* | The query itself, with the *FetchXML* tokens filled in | `resolve`, `fillTokens` |
| *Filter by field* and *Filter column* | `<condition attribute="<Filter column>" operator="eq" value="<parent id>"/>`, while the parent has a value | `parentCondition`, `buildFetch` |
| *Extra filter* | The `<filter>` a form script puts in the bound text column | `filterOf`, `buildFetch` |

`scope()` gathers the token values, the parent condition and the *Extra filter*. They apply to every query: searches,
browsing, the choice modes' options, the recent records, the checks of **New** and Advanced lookup picks, and the
Advanced lookup dialog when it is offered.

**Tokens.** `tokens()` gives each token of the *FetchXML* its value: `{currentuser}` the user's id, `{recordid}` the
record's id (none on a new record), and `{value1}` to `{value3}` the value of the column bound to *Filter value 1* to
*Filter value 3* (`tokenValue`, then `tokenText` for the condition's operator):

| Column | What goes into the query |
| --- | --- |
| Lookup | The record's id |
| Choice, whole number, decimal | The number |
| Choices | One `<value>` per choice; the token must be the whole `value` attribute or `<value>` element |
| Yes/no | `1` or `0` |
| Date only | `YYYY-MM-DD`: the day the user picked |
| Date and time | The UTC time, `YYYY-MM-DDThh:mm:ssZ`; for a time zone independent column, the time as entered; the day alone with the `on` operators |
| Text | The text; in `like`, `begins-with` and `ends-with` conditions, with `%`, `_` and `[` escaped |

A token without a value makes its condition true: `assumeTrue` removes the condition, and an `or` filter around it.

**Blocked.** With *When the filter is empty* = *Show no records*, the field is blocked (`blocked`) while *Filter by
field* or a token has no value. The list says "Select *column* first." with the empty column's name, or "Save the
record first." for `{recordid}`, and nothing can be picked, created or looked up.

**When a filter changes.** `Model.source` holds the scope. When it changes, an open Lookup list runs its query again
(`requery`), the choice modes load their options again, and the recent records are read for the new scope.

**Removing the selections that no longer match.** With *When the filter changes* = *Remove selections that don't
match*, `watchParent` sees the parent change in `updateView` and calls `dropUnmatched`:

1. `mismatched` reads the *Filter column* of the selected records by id, and `change` removes those that point to
   another parent. Records the user can't read don't come back, so they stay.
2. When the parent is cleared and *When the filter is empty* = *Show no records*, the field is emptied.
3. When the check fails, the note says "The selected records couldn't be checked against this field's filter. Check
   them before you save." The check runs again each time the pointer or the focus comes into the field (`recheck`).
   The note goes when a check succeeds, when the field is emptied and when the parent is cleared.
4. A read-only field waits, and checks once it can be edited (`due`).

The filter values and the *Extra filter* never remove selections.

**Extra filter.** A form script sets the bound text column; setting a bound column with `setValue` redraws the
control at once, so the next query uses the new filter. `read` checks the text with `filterOf` when it changes: one
`<filter>` holding `<filter>`, `<condition>` and `<value>` elements, on the table's own columns (no `entityname`, no
`valueof`). Anything else makes the field read-only with a setting problem until the script sets a valid filter
([Examples](../README.md#examples) has a script).

### 5.8 Maximum selections and hidden lookup columns

`FlexLookup/index.ts`, `limit` (about lines 422–427):

```ts
private limit(): number {
    const s = this.settings!, p = this.context.parameters, raw: unknown = p.maxSelections?.raw;
    const hidden = s.stopAtHidden && this.onPageForm() ? s.slots.findIndex((slot, i) => i > 0 && hiddenOnForm(p[slot]?.attributes?.LogicalName)) : -1;
    const room = hidden > 0 ? hidden : s.slots.length;
    return typeof raw === "number" && Number.isFinite(raw) ? Math.min(room, Math.max(1, Math.floor(raw))) : room;
}
```

* **The columns.** Every bound lookup column. With *Hidden lookup columns* = *Stop at the first hidden one*, only the
  columns before the first *Lookup 2* to *Lookup 20* column whose controls on the form are all hidden (`hiddenOnForm`,
  `getVisible()`), for example by a business rule. The form is read through `Xrm.Page`, and only while it shows this
  record (`onPageForm`), on main and quick create forms.
* **Maximum selections.** A number, or a whole number column: at least 1, at most the columns; blank uses them all.
  When the bound column is cleared, the form keeps passing its old value until the record is loaded again, so the old
  limit stays.
* **When it is read.** Nothing watches the hidden columns. `render` keeps the limit it drew (`shownLimit`); `recheck`
  reads it again when the pointer or the focus comes into the field, and draws again when it changed. `pick` refuses a
  pick made against an older limit, and draws instead.

What the limit does:

* `change` refuses to grow past it. Removals are always allowed, and records above a lowered limit stay: the heading
  then says "5 selected" rather than "5 of 3 selected".
* Lookup mode: without checkboxes, a full field loses its search row and closes its list. With checkboxes, the search
  row stays, the rows not ticked are greyed (`aria-disabled`), and a tick says "4 of 4 selected".
* Dropdown, Radio buttons and Buttons that hold several records disable the options not selected (`entries`).
* **New** and Advanced lookup aren't offered once the field is full (`room`), and Advanced lookup picks one record when
  only one fits.

**One record.** `single` is true with one lookup column, or with a limit of 1 while the field holds at most one
record. The field then acts as a lookup of one record (`Model.max` is 1): the placeholder is "Look for *column*", a
pick replaces the record, the Dropdown starts with `---`, Radio buttons add **None**, and Buttons act as radio buttons.

### 5.9 Required, read-only and locked columns

**Required.** `Model.min` is the position of the last required lookup column (`RequiredLevel` 1 or 2). It only changes
what assistive technology hears: `aria-required` on the search box, the Dropdown and a radio group; ", Required" in the
field's description, on the first `min` chips and in the label of the group of check boxes or toggle buttons of a
field that takes several records.

**Read-only** (`readOnly`):

| Cause | Found by | Note under the field |
| --- | --- | --- |
| A setting problem | `readSettings`, `resolve`, `checked` | "Bind Lookup 1 to Lookup 20 in order, to different lookup columns of the same table." or "A FlexLookup setting is not valid. Check the view, FetchXML, column and filter settings.", with the setting and why for people who can change forms |
| A saved value that isn't one record of the table | `read` (`badValue`) | "A saved value doesn't belong to this table. Contact your administrator." |
| An *Extra filter* that isn't valid | `read` (`whereIssue`) | The setting problem |
| The bulk edit form (form type 6) | `bulkEdit`, again in `change` | "This field can't be changed for several records at once. Open each record to change it." |
| A lookup column the user can't read | `security.readable` | None; a `********` chip for each such column |
| The control is disabled, by the form, a rule or a script | `context.mode.isControlDisabled` | None |
| No lookup column can be edited | `security.editable` | None |

A read-only Lookup field has no search row, no × and no focus line; empty, it is an empty grey box. Its chips still
open their records. The Dropdown shows no chevron, no **Clear selection** and no list; Radio buttons and Buttons grey
the records not selected. The note of a setting problem has no **Dismiss**: it stays until the setting is fixed.

**Locked columns.** `change` refuses a change with a note, which **Dismiss** closes in Lookup mode:

* "You don't have permission to change *column*." when a column the change needs can't be edited by the user (field
  security), and when the *Selections summary* column can't be;
* "*column* can't be changed on this form." when the change needs a *Lookup 2* to *Lookup 20* column whose controls on the
  form are all disabled (`lockedOnForm`). This is why those fields must not be locked on the form.

### 5.10 The selections summary

With *Selections summary* bound to a text column, the control writes the chip text of the selected records into it
(`summarize` in `index.ts`).

* **The text.** Each record's chip text (`text`), joined by "; ", for example "Contoso (Pat Morgan, Seattle); Fabrikam"
  with *Chip text format* = *Brackets*. Chip text columns secured by field security are left out (`secured`). A text
  longer than the column takes is cut, ending with "…"; when the column's maximum length isn't known, at 4,000
  characters, or 1,048,576 for a multiple lines of text column.
* **When it is written.** `change` writes it with the lookup columns, on each change the user makes. From then on,
  `resync` keeps it in step when the lookup columns change while the record is open, by a script or a rule. It is never
  written when a record opens. When the chip text arrives after a change (`summaryDue`), `hydrate` writes it again.
  `open` sets `summaryDue` too when a chip's record closes in a dialog after a summary was written, so a change made
  there reaches the summary.
* **The output.** `getOutputs` adds `summary` once the text is known; with no record selected, it is `undefined`.
* **Locked.** A summary column the user can't edit isn't written, and the selection can't change (5.9).

## 6. The view in detail

The views draw what the controller's model says ([4.5](#45-viewts-the-view-interface)). This chapter describes their
look, the keyboard, the focus, where the lists go, what assistive technology gets, and how a redraw leaves the user
where they were.

### 6.1 Matching the native lookup

Lookup mode copies the platform's native lookup, and the Dropdown the form's choice field: sizes, colours, texts and
behaviour. To check a change, put a native lookup on the same form and compare the two, state by state. The colours
below are the fallbacks in `flexlookup.css`; with a theme, the app's colours replace them (`applyTheme`,
[3.6](#36-styles)).

| Lookup mode | Look |
| --- | --- |
| Box (`.flx-box`) | `#f5f5f5`, 4 px corners, at least 32 px high, no border. With the focus, a 2 px `#0f6cbd` line grows under it in 200 ms; none when read-only |
| Chip (`.flx-chip`) | 24 px high, `#ebf3fc` (`#cfe4fa` under the pointer), 4 px corners; the text `#115ea3`, underlined while a click opens the record; the × 10 px |
| Search row | 32 px high; the text 14 px `#242424`; the placeholder and `---` `#707070` |
| Magnifier, "+N" | 32 px high, the magnifier `#616161`, "+N" `#242424`; `#0f6cbd` under the pointer, `#115ea3` pressed |
| List (`.flx-pop`) | White, 4 px corners, shadows `0 0 2px` and `0 8px 16px`, at least 350 px wide |
| Heading | A `#fafafa` bar, at least 32 px high, 4 px in from the edges |
| Rows | At least 48 px high; `#f5f5f5` under the pointer, `#ebebeb` under the pointer on the row that is the tab stop; details 12 px `#616161`; the rows scroll past 225 px |
| Strip | At least 43 px high, a `#d1d1d1` line on top; **New** 12 px with a `#424242` plus sign |
| Checkbox (`.flx-cb`) | 16 px, `#616161` border; ticked, `#0f6cbd` with a white tick |
| Note under the field | `#bc2f32`, 12 px |
| Icons | 14 px glyphs of the app's icon font, `Dyn CRM Symbol`, once it has loaded (`hasSymbolFont`); SVG paths of the same shapes before |

| Other modes | Look |
| --- | --- |
| Dropdown (`.flx-dd`) | A 32 px `#f5f5f5` box with the same focus line; `---` in `#707070` when empty; a 20 px chevron, which **Clear selection** replaces once there is a value |
| Dropdown list (`.flx-lb`) | White, 4 px padding, at least 160 px wide; options 32 px high, `#f5f5f5` under the pointer; the keyboard's option framed in 2 px black; a check mark for one record, check boxes for several |
| Radio buttons | 16 px circles with a `#616161` border; selected, a `#0f6cbd` border and dot; check boxes when the field takes several records |
| Buttons (`.flx-tb`) | At least 96 × 32 px, white with a `#d1d1d1` border, semibold; selected, `#0f6cbd` with white text |
| **More...** | A link, `#115ea3` |

**The table icon** (*Table icons* = *Show*): `tableIcon` shows the table's own icon (`IconVectorName`) as an image
from `/WebResources/`. When the name isn't a plain web resource path, or the image fails, it shows the account,
contact or team glyph, or the glyph for any other table.

**States of the box.** `render` sets classes on `.flx-box`; the CSS adds `:hover` and `:focus-within`.

| Class | State |
| --- | --- |
| `flx-readonly` | Read-only: no focus line (5.9) |
| `flx-all` | Every chip shows: expanded with "+N", or *+N* = *Off* |
| `flx-on-hover`, `flx-on-click` | *Search row* = *On hover* or *On click*: the search row takes no room until the pointer (*On hover*) or the focus comes |
| `flx-active` | The list is open |
| `flx-hold` | A press outside the field is held (6.6) |
| `flx-dash`, on the search box | The `---` of an empty field at rest (`idle`) |

**Behaviour that follows the native lookup:**

* An empty field shows `---` at rest, and its placeholder under the pointer or with the focus (`idle`); a field that
  holds one record says "Look for *column*", with the column's display name.
* A click in the empty search box lists the recent records, or prompts "Type to search or press Enter to browse"; Enter
  lists every record. The list is headed by the table's plural name; each row has the table's icon and its details on
  lines of their own, the second and later ones behind More details.
* Without checkboxes, a pick closes the list, and in a field that holds several records the picked record leaves it.
* The strip at the bottom keeps its height without **New**.
* Text typed stays when the list closes; Enter, ↓ and a click don't search it again, and a press outside the field
  drops it (`watchText`).
* The accessible names and the announcements (6.5), the keyboard (6.2), and the list's side and edge (6.4).

What Lookup mode adds, off by default: *Checkboxes*, *Search row*, the *Magnifier* in the bottom corner, *+N* = *Off*,
*List header*, *Placeholder*, and *New* without the strip. A field that holds several records says "Select or search
options" in its empty search box. Notes that aren't setup problems have **Dismiss**, and **More...** shows in the
strip when the list can't load more by itself (5.6). There is no Advanced lookup link.

### 6.2 Keyboard

Lookup mode moves the focus itself: to the chips, into the rows and to the commands of the strip. Keys pressed while an
input method composes text (`isComposing`, `keyCode` 229) are left to it.

**Search box** (`wire`, `navKey`):

| Key | List closed | List open |
| --- | --- | --- |
| Enter | Nothing typed: brings the field into view and lists every record. Text left: nothing | Over search results, the first row is picked, or ticked with checkboxes (never unticked). Otherwise: as when closed |
| ↓ | Nothing | The first row takes the focus, when rows show |
| Escape | Goes on to the form | Closes the list; the text stays |
| Typing | Opens the list and searches (5.2) | Searches |
| Tab, Shift+Tab | As for any field | Round the field and the list (6.3) |

**Magnifier** (`find`): Enter, Space or a click puts the focus in the search box and searches the typed text, or lists
every record. A field that holds its one record has no search box: the focus stays on the magnifier, and from the
keyboard the field is first brought into view. ↓ and Escape act as in the search box.

**Chips** (`chipKey`). Only the first chip is a tab stop; the × buttons aren't. ← and → move to the previous or
next visible chip, swapped right to left. Backspace or Delete removes the record, and the focus goes to the search
box. Enter opens the record (*Chip click*), in a new window with Ctrl, Shift or Cmd. Escape closes an open list. On
"+N", Enter or Space expands the chips and the focus stays on the button, now Collapse; Collapse sends the focus to
the search box, or to the first chip.

**Rows** (`rowKey`). One row at a time is a tab stop (`focusRow`).

| Key | Does |
| --- | --- |
| ↓ | Next row; on the last row, the next page |
| ↑ | Previous row; from the first, back to the field (`home`) |
| → / ← | Shows / hides the row's other details; swapped right to left |
| Enter, Space | Picks or ticks the row; on More details, shows or hides the details |
| Escape | Closes the list; the focus goes back to the field |
| A character | Goes to the search box, at the end of its text, AltGr characters too |

**New**, **More...** and the **All records** / **Recent records** switch: Enter and Space press them (`pressable` gives
the switch, a link, its Space), and Escape closes the list (`escapes`).

**Keys held down** act once: Enter on a button of the field (the box's `keydown`), and the Enter or Space that picked a
row, whose repeats are swallowed until the key is released (`swallow`). Every click of a chip's delete button removes
a chip, however fast. A double-click on a chip's name opens it once, and a fast second click that lands on the next
chip's name opens nothing (`event.detail`).

**Dropdown** (`dropdownKey`). The focus stays on the field, and `aria-activedescendant` points at the highlighted
option. A held Enter or Space acts once.

| Key | List closed | List open |
| --- | --- | --- |
| ↓, ↑, Enter, Space | Opens the list on the selected option, or the first | ↓ ↑ move. Enter, Space: one record, picks it and closes; several, ticks and stays open |
| Home, End, Page Up, Page Down | Nothing | First, last, 10 up or down |
| A character | Opens the list on the next option that starts with it | Moves the same way; characters typed within 500 ms add up |
| Escape | Goes on to the form | Closes |
| Alt+↑ | Opens | One record: picks the highlighted option and closes; several: closes |
| Tab, Shift+Tab | As for any field | One record: picks the highlighted option; several: closes. The focus moves on |

**Radio buttons** are the browser's radio group: the arrow keys move and select, and Tab enters the group at the
selected one; read-only, the arrow keys do nothing. When the field takes several records, they are check boxes,
ticked with Space. **Buttons** for one record form a radio group with one tab stop: the arrow keys, Home and End move
and select (`radioKey`), and Delete or Backspace clears. For several records, each button is a tab stop that Enter or
Space toggles. A held Enter acts once (`pressOnce`).

### 6.3 Focus and the form's keyboard library

**Tab in an open list.** While the Lookup list is open, Tab and Shift+Tab go round the field and the list. The list
comes right after the box (`open`), so the browser's own Tab goes from the field into it; `loop` closes the circle.

`FlexLookup/lookup.ts`, `loop` (about lines 481–488):

```ts
private loop(event: KeyboardEvent): void {
    if (event.key !== "Tab" || !this.pop || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.keyCode === 229) return;
    const stops = [...tabStops(this.box), ...tabStops(this.pop)], target = event.target as Node;
    const side = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
    if (!stops.length || stops.some(stop => target.compareDocumentPosition(stop) & side)) return;
    event.preventDefault();
    stops[event.shiftKey ? stops.length - 1 : 0].focus();
}
```

The stops are the field's (the first chip, "+N", the search box, the magnifier) and the list's (the switch, the row
that is the tab stop, **New**, **More...**), as far as they show. Escape closes the list, and Tab then leaves the field.

**Tabster.** On the form page, the platform's keyboard library, Tabster, handles Tab before any other code and can
move the focus out of an open list. Its own setting, `data-tabster='{"focusable":{"ignoreKeydown":{"Tab":true}}}'`
(`ownTab` in `ui.ts`), makes it leave Tab to the element that carries it and everything inside:

* Lookup mode: `open` puts it on the list and on the box, and `close` takes it off the box (the list goes). The box
  needs it too: from the magnifier, Tab must reach the list or come round to the first chip, also when the list holds
  no stop, only a message with **New** hidden.
* Dropdown: `openList` puts it on `.flx-dd` and `close` takes it off, so that Tab reaches `dropdownKey` and picks the
  highlighted option.
* A closed field carries none: its Tab is the form's, as for any other field.

Check Tab on a real form page, where Tabster runs ([7.2](#72-what-to-check)).

**Where the focus goes.** `home` puts it in the search box; without one, on the magnifier while the list is open, or
else on the first chip. A pick without checkboxes sends it to the search box, or to the chip in a field that holds one
record. A tick leaves it where it was: on the row from the keyboard, in the search box after a click, since with
checkboxes a press in the list takes the focus only on its buttons. Removing a chip, Escape in the list, the end of
**New**, and **Dismiss** when it had the focus, call `home`.

**Opening on a click** (`lateOpen`): a press in the search box opens the list in a timer, and only if the focus is
still in the field and no list opened meanwhile; Escape cancels it. A quick Escape or click elsewhere is never
followed by a late list.

**Leaving.** A press outside the field and its list, or the focus moving out, closes the list (`trackLayer`). When the
window loses the focus, a focus that was in the Lookup list goes back to the field without scrolling (`shut`).

### 6.4 Positioning the list

Both lists float above the form. The Lookup list, `div.flx-pop`, comes right after the box; the Dropdown list,
`div.flx-lb`, at the end of the root. `showLayer` puts them in the browser's top layer with the Popover API
(`popover="manual"`, `showPopover`), so no form section can cut them off; without the API they are still `position:
fixed` with `z-index: 1000`. `place` puts the Lookup list next to the field when it opens, on every draw, and whenever
the field or the window moves:

1. **Width.** The field's width, at least 350 px, at most the window without its scrollbar. The list starts at the
   field's start edge, the right edge right to left. Where it would cross the window's edge, it lines up with the
   field's far edge; where neither fits, it slides just inside the window. Positions are whole pixels.
2. **Side.** Below while the field's top is in the upper half of the visible window (the visual viewport), above in
   the lower half, unless that side has less room than `leastSpace` and the other side has more. `leastSpace` is
   131 px: the heading, one row and the strip; 36 px less without a heading, 43 px less without the strip. The side is
   kept while the list is open, and chosen again by the same rule only when less than `leastSpace` is left on it. Each
   opening chooses anew (`close` clears `down`).
3. **Height.** Below, the list starts under the field, with a 1 px margin; above, its bottom overlaps the field's top
   pixel. It is at most as high as the room on its side.

**The Dropdown list** (`ChoiceView.place`) opens 2 px below the field when the list, up to 300 px, fits there or there
is at least as much room below as above, and 2 px above otherwise. It is as wide as the field, at least 160 px, and
stays inside the window's width.

**Following the field.** While a list is open:

* `follow` watches the field with an `IntersectionObserver` whose root margin is the field's own rectangle, so that any
  move of the field fires it, and with a `ResizeObserver`; nothing runs while the field stays still;
* `trackLayer` places the list again on a scroll outside it, a window resize and a change of the visual viewport;
* in Lookup mode, a `ResizeObserver` on the root measures the chips again ("+N") and places the list.

**Closing by itself.** A list closes when its field leaves the view or loses its box: scrolled out, hidden by a script,
or on another form tab (`watchVisible`). It closes on a press outside the field and the list, when the focus moves out
and when the window loses the focus (`trackLayer`). In Lookup mode, `update` also closes it when the field turns
read-only, changes between one and several records, or fills up without checkboxes.

### 6.5 Accessibility

| Lookup mode | Role and attributes |
| --- | --- |
| Search box | `role="combobox"`, `aria-haspopup="tree"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls` (the list, while open), `aria-label` "*Label*, Lookup" or "*Label*, Multiple Selection Lookup", `aria-required`, `aria-describedby` (the note); `title` "Select to enter data" in a field that holds several records |
| Magnifier | `title` "Search", `aria-label` "Search records for *Label*, Lookup field", `aria-haspopup="tree"`, `aria-expanded`, `aria-controls` |
| Corner magnifier | `tabindex="-1"`, `aria-hidden="true"`: for the pointer only |
| Chips | `ul` with `title` *Label*. Each name: `role="link"`, `aria-label` its text (with ", Readonly" or ", Required"), `title`, `aria-describedby` (the field's description and the note), and `aria-disabled="true"` when it opens nothing |
| × | `aria-label` "Delete *text*" |
| "+N" | `aria-label` "Expand selected records +N" or "Collapse selected records", `aria-haspopup="tree"` |
| List | `aria-label` "Lookup results"; its results part "*Column* Lookup results"; heading and strip `role="presentation"` |
| Rows | `ul` with `role="tree"`, `aria-label` "Lookup results" or "Lookup recently used results", `aria-multiselectable` with checkboxes. Each row: `role="treeitem"`, `aria-selected`, `aria-disabled` (full), `aria-label` the name and every detail, `aria-describedby` the hint "Press the left or right arrow keys to toggle additional details" when it has More details, `aria-expanded` once toggled |
| More details | `aria-label` "More details for record: *name*", `aria-expanded` |
| **All records** switch | An `a` with `role="button"` |
| Note | `role="alert"` |

| Other modes | Role and attributes |
| --- | --- |
| Dropdown | A `button` with `role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `aria-label` *Label*, `aria-required`, `aria-readonly`, `title` the text shown, `aria-describedby` (note and caption) |
| **Clear selection** | `aria-label` "Clear selection" |
| Dropdown list | `role="listbox"`, `aria-label` *Label*, `aria-multiselectable`; options `role="option"`, `aria-selected`, `aria-disabled` |
| Radio buttons | `role="radiogroup"` for one record, `role="group"` for several, `aria-label`, `aria-required`, `aria-readonly`, `aria-describedby`; real `input` elements, invisible over the drawn circles and boxes |
| Buttons | One record: `role="radio"`, `aria-checked`, and `aria-keyshortcuts="Delete"` on the selected one. Several: `aria-pressed` |

**Live regions** (`.flx-sr`, `role="status"`, `aria-atomic`, visually hidden):

* Lookup mode, `status`: "*text* added", "Removed *text* record", and "4 of 4 selected" for a refused tick. `say`
  empties it and writes 30 ms later, so the same text is read again.
* Lookup mode, `found`: what the open list shows, for example "25 items found. More items may load when bottom of list
  is reached." or its message. The constructor adds it, so it is in the page before its first text.
* Choice modes, `status`: the open Dropdown's message ("Loading...", "Records couldn't be loaded."), a refused tick,
  and a **Try again** or **More...** that failed.

Two hidden `div` elements of the Lookup mode hold the field's description for the chips ("*Label*, Multiple Selection
Lookup", with ", Required" and ", Readonly") and the More details hint for the rows. Their ids, and every id an ARIA
attribute points at, come from `uniqueId` ([3.6](#36-styles)).

**Contrast, motion and direction.** In Windows high contrast, a `@media (forced-colors: active)` block outlines the
box, the chips and the lists, and shows the focus, the hovered commands and the selected states in `Highlight`; the
check boxes of the Dropdown and Radio buttons keep Fluent's forced-colours defaults, a tick in `CanvasText`. With
`prefers-reduced-motion`, nothing is animated. With `userSettings.isRTL`, the root gets `dir="rtl"`: the CSS uses
logical properties, the arrow keys swap, and the lists start at the field's right edge.

### 6.6 Redraws and scrolling

The controller's `render` runs on every `updateView` and after every action. The views keep this cheap, and keep the
user's place: the focus, the typed text and the form's scroll position. `update` stores the model, compares
`modelKey`, a JSON text of what the view shows, with the last one, and returns when it is the same; values that need
no redraw, such as `minChars` and `delay`, still apply, since the view reads the stored model.

**Lookup mode builds its field once.** The box, the line of chips, the search box and the magnifier are made in the
constructor. `render` changes their classes and attributes (`attrs` writes only what changed) and places them with
`arrange`:

`FlexLookup/lookup.ts`, `arrange` (about lines 17–23):

```ts
function arrange(parent: Element, children: (Element | undefined)[]): void {
    const wanted = children.filter((child): child is Element => !!child);
    for (const child of Array.from(parent.children)) if (!wanted.includes(child)) child.remove();
    wanted.forEach((child, i) => {
        if (parent.children[i] !== child) parent.insertBefore(child, parent.children[i] ?? null);
    });
}
```

An element that keeps its place is left alone, so the search box keeps the focus, the text, the caret and an input
method's composition across redraws.

**Chips are kept per record** (`kept`). A chip is built again only when what it shows changes: its text, its label,
whether it opens, read-only, the icon or the icon font. Clicks and keys find their record by `data-id`, never by
position. When a redraw replaces the chip that has the focus, the new chip takes it, without scrolling.

**"+N"** (`fit`). The chips are measured with the button taken out of the line (`position: absolute`) rather than
hidden, so it keeps the focus. The chips that wrap below the first line, and those the button pushes off it, are
hidden and counted on it.

**The user's own action, or something else.** `act` sets `acting` while an action of the user runs. When the element
that has the focus goes (a chip removed, the search row gone, a row or **New** hidden, a note cleared), the focus goes
to `home`: brought into view after the user's own action, and with `preventScroll` after a change made elsewhere, so
that a form scrolled away from the field stays where it is. Three keyboard openings bring the field into view first
(`scrollIntoView({ block: "nearest" })`): Enter in the empty search box, the magnifier of a field without a search box,
and the keys that open the Dropdown list.

**The list between states.** `show` keeps the results part and its strip while the list goes from "Loading..." to rows
or a message, so **New** keeps the focus when the results arrive. A new page only adds rows at the end
(`appendRows`), and the scroll position stays.

**Choice modes.** The Dropdown keeps its button; Radio buttons and Buttons build their group again. `ChoiceView.render`
gives the focus back to the element with the same `data-key`, or to the one at the same place, and scrolls only if
what had the focus was on screen (`onScreen`). While nothing can take it yet, `keepFocus` waits for the next draw
until the user presses elsewhere. The open Dropdown list moves its highlight without being built again (`highlight`).

**The search row holds** (`holdRow`). With *Search row* = *On hover* or *On click*, a press outside the field moves the
focus at once and would fold the row, moving everything under the field before the click lands. While such a press is
held, the box keeps `flx-hold`; it goes after the click, 600 ms after the release at the latest, or when the window
loses the focus.

## 7. Testing your changes

Try every change on a form in a development environment, with the unmanaged package (2.5). This chapter describes a
test form, what to check on it, and how to check a build before you release it.

### 7.1 A test form

Keep one form in the development environment for FlexLookup, not a form that people use:

1. **Lookup columns.** On the form's table, create three or more lookup columns to one table, for example *Client*,
   *Client 2* and *Client 3* to the Client table
   ([Prepare the lookup columns](../README.md#prepare-the-lookup-columns)). Give that table more records than one page
   of the Lookup mode's list holds (25, 5.2), with names that begin with the same letters, so that you can try
   searching and paging.
2. **The field.** Add FlexLookup to the field of the first column, bind the others to *Lookup 2* and on, and keep
   their fields in a hidden section. Save and publish the form
   ([Add the control to a form](../README.md#add-the-control-to-a-form)).
3. **A native lookup.** Put the field of another lookup column to the same table on the form, with the platform's own
   control, so that you can compare the two side by side (6.1).
4. **Columns for the bound settings** you work on: a whole number column for *Maximum selections*, a text column for
   *Selections summary*, another for *Extra filter* with a form script that fills it
   ([Examples](../README.md#examples)), a lookup column for *Filter by field*, and columns for *Filter value 1* to *3*
   ([Appendix A](#appendix-a-settings-reference)).
5. **A quick create form** of the same table with the field set up the same way: FlexLookup works on quick create
   forms as well as main forms.

To try a setting, change it in the form designer, save and publish the form, and reload after about 5 minutes (2.5).
A new or renamed setting reaches the form designer only after the import and **Publish all customizations** (3.2).

### 7.2 What to check

Go through the points that concern the change, with the browser's developer tools open: a failed request shows in
**Network**, and FlexLookup reports a problem in the note under the field, not in the console (chapter 10).

* **Every display mode**: *Lookup*, *Dropdown*, *Radio buttons* and *Buttons*, in a field that takes one record (one
  lookup column, or *Maximum selections* = 1) and in one that takes several (5.8). Pick, remove and clear records, and
  open **More...**. In Lookup mode, also search, browse with Enter, scroll to the next page, open a chip and create a
  record with **New** (chapter 5). Compare the Lookup mode with the native lookup, state by state (6.1).
* **The settings you changed**: each of their choices, blank where blank has a meaning
  ([Appendix A](#appendix-a-settings-reference)), and a value that can't work. The field must then turn read-only with
  a note, which names the setting for a user who can change forms (5.9).
* **The keyboard** (6.2): Tab and Shift+Tab into, through and out of the field and its open list on the form page,
  where the platform's keyboard library takes Tab first (6.3); the arrow keys, Home, End, Enter, Space, Escape,
  Backspace and Delete; and a key held down, which acts once.
* **Screen reader names** (6.5): with a screen reader, or in the accessibility tree of the developer tools, the names
  of the search box, the chips and the rows, the announcements "*text* added" and "Removed *text* record", and the
  count in the heading of a list with check boxes.
* **Required and read-only columns** (5.9): *Lookup 1* required; the field disabled on the form; a lookup column that
  the user can't read, or can't edit, under column security; a *Lookup 2* to *Lookup 20* field locked on the form;
  the bulk edit form.
* **Quick create forms**: the same checks on the quick create form, where *Hidden lookup columns* and locked fields
  are read as on the main form (5.8), and **New** with *New* = *Quick create form* (5.5).
* **A French-speaking user** (3.5): the texts of the field and its list, and the setting names in the form designer.
  Set your user language to French; the environment must have it enabled.
* **A narrow window**: the Lookup list stays inside the window, at least 350 px wide where the window allows it,
  opens on the side with room and follows the field when the form scrolls (6.4); "+N" counts the chips that don't fit
  on the first line (6.6).
* **Saving and reopening the record**: after the save, the selected records are in the lookup columns from *Lookup 1*
  on, in order (1.2), and the *Selections summary* column holds their chip texts (5.10). Reopened, the field shows
  the same records.

### 7.3 Checking a build before you release it

Check the packages that `node scripts/build.mjs` makes, not a development build:

1. **Build.** Raise the version (2.6), then run `npm ci`, `npm run typecheck` and `node scripts/build.mjs`
   (chapter 8). The script stops when the manifest or the solution doesn't carry the version of `package.json`, when
   the built manifest lacks a property, and when `bundle.js` isn't a production build.
2. **Import.** Import `dist/FlexLookup_unmanaged.zip` into a development environment, select
   **Publish all customizations**, and reload after about 5 minutes. To be sure that the page runs the new build,
   search its sources for a text you changed (2.5).
3. **Check.** Go through 7.2 in every display mode, and compare the Lookup mode side by side with a native lookup
   (6.1).
4. **Upgrade.** In an environment that runs the previous version, import the package of the same kind over it, as
   the README's [Upgrade](../README.md#upgrade) describes, and check that the forms keep their settings and the
   records their selections.

## 8. Building and packaging

`node scripts/build.mjs` builds the two packages from a clean state. It needs the npm packages (`npm ci`) and the
.NET SDK ([2.1](#21-tools)). It doesn't need Python, but it checks that `scripts/manifest.py` was run. The steps:

1. **Packages installed.** Without `node_modules`, it stops with "Run npm ci first."
2. **Version.** It reads the version from `package.json`, and stops unless the manifest's `<control>` element and
   every `<resx>` element have it, and `Solution.xml` has it with `.0` added: "The manifest and the solution must have version ... from
   package.json. Run: python scripts/manifest.py". The version in `package.json` is the only one you set;
   `manifest.py` copies it ([3.2](#32-the-manifest-and-scriptsmanifestpy)). Then it prints
   `Building KV.FlexLookup <version>`, with the name taken from the manifest.
3. **Clean.** It deletes `out`, `obj`, `solution/bin` and `solution/obj`, so nothing from an earlier build gets into
   the packages.
4. **Build.** It runs `dotnet build -c Release -nologo -v:minimal` in `solution/`. The solution project references
   `FlexLookup.pcfproj`, whose PCF build targets run `npm run build` with `--buildMode production` into
   `out/controls`; the solution project then packs the result. The first build downloads the NuGet packages
   `Microsoft.PowerApps.MSBuild.Pcf` and `Microsoft.PowerApps.MSBuild.Solution`, version 1.52.1, and
   `Microsoft.NETFramework.ReferenceAssemblies`.
5. **Checks.** Every `<property>` of the source manifest must be in the built manifest,
   `out/controls/FlexLookup/ControlManifest.xml` ("The built manifest has no ...: the package is stale."), and
   `bundle.js` must have 50 lines at most ("bundle.js has ... lines: it isn't a production build.").
6. **dist.** `solution/bin/Release` must hold two zips ("Expected a managed and an unmanaged package, found: ...").
   The script copies `FlexLookup_managed.zip` to `dist/FlexLookup_managed.zip` and `FlexLookup.zip` to
   `dist/FlexLookup_unmanaged.zip`, and prints both paths. The names carry no version: it is inside each solution.

**The solution project.**

| File | What it holds |
| --- | --- |
| `solution/solution.cdsproj` | The MSBuild project of the solution (`Microsoft.PowerApps.MSBuild.Solution`). It packs `solution/src`; `SolutionPackageType` `Both` makes an unmanaged and a managed package from the same sources, and the `ProjectReference` to `..\FlexLookup.pcfproj` adds the control |
| `solution/src/Other/Solution.xml` | The unique name `FlexLookup`, its display name and description, `<Version>1.0.26.0</Version>` (written by `manifest.py`), and the publisher `KV` with the prefix `kv` and the choice value prefix 72720. `RootComponents` is empty: the build adds the code component `kv_KV.FlexLookup` (type 66) from the project reference |
| `solution/src/Other/Customizations.xml`, `Relationships.xml` | Empty lists, apart from language 1033 in `Customizations.xml` |
| `FlexLookup.pcfproj` | The control project (`Microsoft.PowerApps.MSBuild.Pcf`), with its output in `out/controls` |

Each package holds `solution.xml`, `customizations.xml`, `[Content_Types].xml` and the folder
`Controls/kv_KV.FlexLookup/` with the files of `out/controls/FlexLookup/`, such as the built manifest, `bundle.js`,
`css/flexlookup.css` and the two `.resx` files.

**Managed and unmanaged.** Both packages hold the same control: the unmanaged one for development environments, the
managed one for test and production ([Managed or unmanaged](../README.md#managed-or-unmanaged)). After an unmanaged
import, select **Publish all customizations**: only that command updates the control's registration.

**Checksums.** Publish the SHA-256 checksum of each package, so that people can check their download:

```powershell
Get-FileHash .\dist\*.zip -Algorithm SHA256 | Format-Table Hash, Path
```

## 9. Customization recipes

Each recipe names the files to change and how to check the result. After any change to the control, raise the
version ([2.6](#26-the-same-version-rule)), build and import; after an unmanaged import, select
**Publish all customizations**. Then try the change on the test form ([7.1](#71-a-test-form)).

### 9.1 Your own publisher

**Goal:** ship the control under your own publisher, for example `Contoso` with the prefix `con`.

| File | Change |
| --- | --- |
| `scripts/manifest.py`, line 179 | `namespace="KV"` in the manifest template, for example to `namespace="Contoso"` (letters and digits). Change it here, not in `ControlManifest.Input.xml`, which `manifest.py` writes |
| `scripts/manifest.py`, line 198 | Optional: the control's display name `FlexLookup` (`ControlName`, in both languages), so that makers can tell the two controls apart in the form designer |
| `solution/src/Other/Solution.xml`, lines 14–20 | The publisher's unique name, display name and description, `KV` |
| `solution/src/Other/Solution.xml`, lines 23–24 | The prefix `kv` and the choice value prefix `72720` |
| `solution/src/Other/Solution.xml`, lines 4–10 | When the KV solution may be in the same environment: the unique name `FlexLookup`, and the display name and description |

Then run `python scripts/manifest.py` and build. No other file of the build names the publisher: `build.mjs` reads
the namespace from the manifest. If the publisher already exists in your
environments, use its unique name, prefix and choice value prefix exactly as they are there. The solution creates no
choices, so the choice value prefix matters only for choices you add.

**What changes.**

- The control becomes `Contoso.FlexLookup`, its solution component `con_Contoso.FlexLookup`, and its files are stored
  under `cc_Contoso.FlexLookup/`.
- It is a different control from `KV.FlexLookup`. Forms keep the KV control until you switch each field to the new
  one in the form designer, enter its settings again, and save and publish the form.
- An environment holds one solution per unique name, so rename the solution when both may meet.
- Its first import needs no new version, because no environment has the control yet. Raise the version for every
  later build.

**Check:** after the import, the solution lists the component `con_Contoso.FlexLookup`, and the form designer offers
the new control for a lookup field.

### 9.2 Add a setting

**Example:** a setting *Recent records shown* for the number of recent records the list shows, which `lookup.ts`
fixes at 10 (`recentMax`).

1. **Add a row to the table of settings.** In `scripts/manifest.py`, add a row to `settings` after `recentRecords`
   (new code):

   ```python
   ("recentCount", "Whole.None", ("Recent records shown", "Enregistrements récents affichés"),
    ("Lookup mode only. How many recent records the list shows, 1 to 20. Blank uses 10.",
     "Mode Recherche uniquement. Nombre d’enregistrements récents affichés dans la liste, de 1 à 20. Vide : 10."), None, None),
   ```

   A row holds the logical name, the type, the English and French display names, the English and French
   descriptions, the choices of an `Enum` as `(name, English, French)` or `None`, and the default (`"0"` for an
   `Enum`, otherwise `None`). The type is a manifest type (`Enum`, `Whole.None`, `SingleLine.Text`, `Multiple`,
   `Lookup.Simple`), or `@` and the name of a type group in `groups`. A `Lookup.Simple` setting, or one listed in
   `bound_settings`, gets `usage="bound"`; any other gets `usage="input"`.
2. **Generate.** `python scripts/manifest.py` writes the property into `FlexLookup/ControlManifest.Input.xml` and its
   texts into both `.resx` files, and prints `57 properties`. `npm run build` then adds it to the generated `IInputs`
   type.
3. **Read it.** In `FlexLookup/settings.ts`, add `recentCount: number;` to the `Settings` interface, and this line to
   the object that `readSettings` builds (new code):

   ```ts
   recentCount: whole(p.recentCount?.raw, 1, 20) ?? 10,
   ```

   `whole` rounds the number and keeps it between 1 and 20; a blank setting gives 10. `Settings.key` holds every
   setting, so a change of this one gives the field a new view ([4.3](#43-settingsts-reading-the-settings)).
4. **Use it.** In `FlexLookup/lookup.ts`, `showRecents` (about line 452), use the setting in place of `recentMax`, and
   delete the constant (new code):

   ```ts
   const shown = this.unpicked(rows).slice(0, this.model.settings.recentCount);
   ```

   The upper limit matches `recentRequestSize` in `data.ts`, the number of items asked of `GetRecentItems`.
5. **Check, build and import.** Run `npm run typecheck`, raise the version ([2.6](#26-the-same-version-rule)), run
   `node scripts/build.mjs` and import the unmanaged package. Then select **Publish all customizations**: publishing a
   form doesn't update the control's list of settings.
6. **Try it.** In the form designer, set *Recent records shown* to 2 on the test form's field
   ([7.1](#71-a-test-form)), and save and publish the form. Open a few records of the lookup table, then click in the
   empty field: the list shows two of them.

**The choices of an `Enum` are numbers.** `manifest.py` numbers them in the order of the row, and `settings.ts` reads
them by position (`pick`). Add new choices at the end; never reorder or remove one, since forms store the number.

**A setting that can be wrong.** Check it in the chain of `fail` calls in `readSettings`, for example
`fail("BadSettings", "<name>", t => t("<key>"))`, with the text under that key in `strings.ts`, in both languages.
Users who can change forms then see the setting's display name (`<name>_Name`) and the reason under the field.

### 9.3 Add a language

**Example:** German.

1. **The settings' texts.** In `scripts/manifest.py` each text is a pair, English then French: the display names and
   descriptions in `settings` and `value_settings`, each choice `(name, English, French)`, the texts in `slots`, and
   `ControlName` and `ControlDescription` in `resx`. Add the German text to each. Then adapt the code that unpacks
   them: `prop_xml` (`for i, (v, _, _) in enumerate(values)`) and, in `resx`, the index
   (`i = 0 if lang == 1033 else 1`) and the unpacking of `slots` and of the choices. Write a file for 1031 too
   (`for lang in (1033, 1036)`), and list `strings/FlexLookup.1031.resx` under `<resources>` in the manifest
   template. Run `python scripts/manifest.py`.
2. **The runtime texts.** In `FlexLookup/strings.ts` each text is `[English, French]`. Add the German text third,
   change `satisfies Record<string, [string, string]>` to three strings, and make `translator` choose it for the
   German language ids 1031, 2055, 3079, 4103 and 5127. TypeScript then reports every text without its German one.
   Users of any other language keep the English texts.
3. **Native wording.** Many English texts are the native lookup's own ("Look for {0}", "Type to search or press Enter
   to browse", "No records found."), so the field reads like the native lookups next to it. Word the German texts as
   the native lookup words them for a German-speaking user ([6.1](#61-matching-the-native-lookup)).
4. **Placeholder.** `ownPlaceholder` compares *Placeholder* with "Select or search options" in every language of
   `strings.ts`, so the German text counts as well.

**Check:** run `npm run typecheck`, then build and import. Set your user language to German (the environment must have
it enabled), open the test form, and look at the list, the messages and, in the form designer, the settings.

### 9.4 Change the look

**File:** `FlexLookup/css/flexlookup.css`. The manifest lists it as a resource
(`<css path="css/flexlookup.css" order="1" />`), so it reaches the page with the control. Its classes start with
`flx-`.

**Colours.** Colours are custom properties, `--flx-*`, whose fallbacks are the native lookup's colours, for example
`background: var(--flx-bg, #f5f5f5)`. Where the app passes a Fluent theme (`context.fluentDesignLanguage.tokenTheme`),
`applyTheme` in `ui.ts` sets each property from its token (`themeTokens`: `--flx-chip` from `colorBrandBackground2`,
and so on). A colour changed only in its fallback therefore shows only where the app passes no theme: write the value
in place of the `var(...)`, or take the property out of `themeTokens`.

**Native measurements to keep.** The Lookup mode matches the native lookup, and the Dropdown the native choice field:

| What | Rule | Value |
| --- | --- | --- |
| The field's grey box | `.flx-box` | `min-height: 32px`, `background: var(--flx-bg, #f5f5f5)`, `border-radius: 4px` |
| The line under the focused field | `.flx-box:focus-within::after` | `border-bottom: 2px solid var(--flx-underline, #0f6cbd)` |
| Chips, and one line of them | `.flx-chip`, `.flx-chips` | `height: 24px`, `background: var(--flx-chip, #ebf3fc)`; `max-height: 32px` |
| The list | `.flx-pop` | `border-radius: 4px`, two shadows, `margin-top: 1px` |
| Heading, rows, and the height of the records part | `.flx-head`, `.flx-row`, `.flx-list` | `min-height: 32px`; `min-height: 48px`; `max-height: 225px` |
| The strip at the bottom of the list | `.flx-foot` | `min-height: 43px`, `border-top: 1px solid var(--flx-stroke, #d1d1d1)` |
| The note under the field | `.flx-note` | `color: var(--flx-error, #bc2f32)`, `font-size: 12px` |
| Dropdown box and options | `.flx-dd`, `.flx-opt` | `height: 32px`; `padding: 6px 8px` |

**Code tied to these sizes.** In `lookup.ts`, `leastSpace` (131), `headSpace` (36) and `footSpace` (43) decide when
the open list has too little room on its side of the field and opens on the other side, and `place()` makes the list
at least 350 pixels wide ([6.4](#64-positioning-the-list)). Change them with the heights of the heading, the rows or
the strip.

**High contrast and motion.** The `@media (forced-colors: active)` block frames the field, the chips and the lists,
and uses system colours. `@media (prefers-reduced-motion: reduce)` turns the transitions off.

**Icons.** The Lookup mode uses the app's icon font, "Dyn CRM Symbol", with an SVG path of each icon for a page
without it (`glyphs` in `ui.ts`); the choice modes use SVG paths (`fluentPaths`).

**Check:** on the test form ([7.1](#71-a-test-form)), compare the field side by side with a native lookup: idle,
hovered, focused, open and read-only. Look at it in a contrast theme and with reduced motion too: the **Rendering**
panel of the browser's developer tools can emulate `forced-colors` and `prefers-reduced-motion`.

## 10. Debugging and troubleshooting

**The control in the browser.** Press F12. In **Sources**, press Ctrl+P and type `bundle.js` to find the control's
file, whose address contains `cc_KV.FlexLookup`. The packaged bundle is minified: select **{}** (pretty print) before
you set breakpoints. Class methods keep their names (`updateView`, `getOutputs`, `dropUnmatched`), and the texts of
`strings.ts` are in the bundle as written, so a search for a message finds the code around it. In **Elements**, the
field is a `div.flx`; its open list (`.flx-pop` in Lookup mode, `.flx-lb` in Dropdown) is a popover inside it.
FlexLookup writes nothing to the console: it shows a problem in a note under the field (`.flx-note`,
`role="alert"`).

**The requests.** In **Network**, filter on `api/data`. [Appendix B](#appendix-b-web-api-requests) lists every
request: the record queries show as `<entity set>?fetchXml=...` (decode the parameter to read the FetchXML), the views
as `savedqueries`. A failed request's **Response** holds Dataverse's error code and message. In the Lookup mode's
list, a search over the quick find record limit (`needsRefining` in `data.ts`) shows "Too many records match. Type
more characters to narrow the search." and any other failure "Records couldn't be loaded. Try again."; the other
modes show "Records couldn't be loaded." with **Try again**. A query Dataverse refuses (`isBadQuery`: `0x80041102`,
`0x80041103`, `0x80041108`, `0x80041120`) also puts a setting problem in the note under the field.

**Setting problems.** The note gives a general message, such as "A FlexLookup setting is not valid. Check the view,
FetchXML, column and filter settings." Users who can change forms (the Write privilege on `systemform`) also see the
setting and the reason, for example "FetchXML: the query isn't valid XML." The README's
[Messages](../README.md#messages) lists every message.

| Symptom | Cause | What to do |
| --- | --- | --- |
| The page still runs the old control after an import | The package had the installed version ([2.6](#26-the-same-version-rule)), or the app still serves the previous form and control definitions | Raise the version and import again; after publishing, reload after about 5 minutes |
| A new or changed setting is missing in the form designer | Only **Publish all customizations** updates the control's registration; publishing a form doesn't | Select **Publish all customizations** |
| Tab leaves the open list on the form page | The form's keyboard library (Tabster) handles Tab before other code | Keep `data-tabster` (`ownTab` in `ui.ts`) on the open list and the field's parts, and try Tab on a real form page ([6.3](#63-focus-and-the-forms-keyboard-library)) |
| The control keeps its state while the user switches form tabs | Forms keep controls in place, hidden; `destroy()` runs only when the user leaves the form | Nothing: the field is as it was when the user comes back |
| Clearing the column bound to *Maximum selections* keeps the old limit | An input setting bound to a column never receives a cleared value, until the record is reloaded; bound settings do receive empty values | Reload the record |
| A search fails with `0x80040203` or `0x80040239` | A `like` condition on a lookup, choice, number or date column, in *FetchXML* or *Extra filter* | Put the condition on the column's name attribute, `<column>name`, which works for lookup, customer, owner, choice, state and status columns. FlexLookup does so itself for the Quick Find view's columns |
| "Could not find a property named ..." after a column was deleted | The app's metadata still has the column | Publish the table and wait about 5 minutes |
| Advanced lookup leaves out records that *FetchXML* lists | With *FetchXML*, Advanced lookup opens on the field's lookup view (the view set for the field on the form, else the table's default lookup view) with the query's filters, so it can't show records that view leaves out, such as inactive ones | Expected. With *FetchXML*, only *Show, also when filtered* offers Advanced lookup; *Show* and *Hide* don't ([5.6](#56-more-and-advanced-lookup)) |
| `build.mjs`: "The manifest and the solution must have version ..." | `package.json` has a version that `manifest.py` hasn't copied | `python scripts/manifest.py` |
| `tsc`: "Cannot find module './generated/ManifestTypes'" | The manifest types are generated, and not committed | `npm run build` or `npm run typecheck` |

**Tips.** A form script's `setValue` on a bound column (a lookup column, *Filter by field*, a filter value,
*Extra filter*) redraws the control at once, so a script can try a filter while you watch. FlexLookup works on quick
create forms as on main forms: when a change concerns the form (`Xrm.Page`, *Hidden lookup columns*), check both.
What users and makers meet is in the README's [Troubleshooting](../README.md#troubleshooting); the messages of the
build script are in [8](#8-building-and-packaging).

## 11. Releasing a new version

1. **Version.** Run `npm version <x.y.z> --no-git-tag-version`, which sets it in `package.json` and
   `package-lock.json`, then `python scripts/manifest.py`, which copies it into the manifest and, as `x.y.z.0`, into
   `Solution.xml`. Raise the third number for fixes and the second for new settings. Every build you import needs a
   higher version than the installed one ([2.6](#26-the-same-version-rule)).
2. **Build.** Run `npm ci`, `npm run typecheck`, then `node scripts/build.mjs` ([8](#8-building-and-packaging)).
3. **Check the build** as [7.3](#73-checking-a-build-before-you-release-it) describes: import
   `dist/FlexLookup_unmanaged.zip` into a development environment, select **Publish all customizations**, reload after
   about 5 minutes, go through [7.2](#72-what-to-check) in every display mode, compare the Lookup mode side by side
   with a native lookup ([6.1](#61-matching-the-native-lookup)), and try the upgrade from the previous version.
4. **Checksums.** Run `Get-FileHash .\dist\*.zip -Algorithm SHA256 | Format-Table Hash, Path`, and write the
   checksums into `README.txt`, which the build doesn't create.
5. **Commit** the version change: `package.json`, `package-lock.json`, `FlexLookup/ControlManifest.Input.xml` and
   `solution/src/Other/Solution.xml`. `dist/` is not committed.
6. Create a release on the repository's **Releases** page and attach the two packages, `README.txt` and the two Word documents.

People who install the new version follow the README's [Upgrade](../README.md#upgrade).

## Appendix A. Settings reference

`scripts/manifest.py` writes these 56 properties into `FlexLookup/ControlManifest.Input.xml`, in this order. Only
*Lookup 1* is required. An `Enum` setting is stored as the number of its choice, and its default is `0`. A number or
text setting has no default value in the manifest: left blank, it behaves as the Default column says. The README's
[Settings](../README.md#settings) explains each one.

| Property | Display name | Type | Usage | Default | Values |
| --- | --- | --- | --- | --- | --- |
| `lookup1` | *Lookup 1* | `Lookup.Simple` | bound | required | The lookup column the control replaces |
| `lookup2` to `lookup20` | *Lookup 2* to *Lookup 20* | `Lookup.Simple` | bound | blank | Lookup columns to the same table as *Lookup 1*, bound in order |
| `displayMode` | *Display mode* | `Enum` | input | 0 (*Lookup*) | 0 *Lookup*, 1 *Dropdown*, 2 *Radio buttons*, 3 *Buttons* |
| `maxSelections` | *Maximum selections* | `Whole.None` | input | blank: every lookup column | 1 to the number of lookup columns; a number outside counts as the nearest end |
| `hiddenColumns` | *Hidden lookup columns* | `Enum` | input | 0 (*Fill them*) | 0 *Fill them*, 1 *Stop at the first hidden one* |
| `chipColumns` | *Chip text columns* | `SingleLine.Text` | input | blank | Up to 5 logical names, separated by commas or semicolons |
| `chipFormat` | *Chip text format* | `Enum` | input | 0 (*Separator*) | 0 *Separator: Name - Detail*, 1 *Brackets: Name (Detail)* |
| `separator` | *Chip text separator* | `SingleLine.Text` | input | blank: " - ", or ", " in brackets | Any text; it gets a space on each side (`,` and `;` only after) |
| `summary` | *Selections summary* | type group `text` | bound | blank | A text column |
| `rowColumns` | *Row details* | `SingleLine.Text` | input | blank: the view's or FetchXML's columns | Up to 5 logical names |
| `moreChips` | *+N* | `Enum` | input | 0 (*On*) | 0 *On*, 1 *Off* |
| `checkboxes` | *Checkboxes* | `Enum` | input | 0 (*Off*) | 0 *Off*, 1 *On* |
| `searchRow` | *Search row* | `Enum` | input | 0 (*Always*) | 0 *Always*, 1 *On hover*, 2 *On click* |
| `searchIcon` | *Magnifier* | `Enum` | input | 0 (*With the search row*) | 0 *With the search row*, 1 *Always, in the bottom corner* |
| `openOnClick` | *Open list on click* | `Enum` | input | 0 (*Off*) | 0 *Off*, 1 *On* |
| `recentRecords` | *Recent records* | `Enum` | input | 0 (*Show*) | 0 *Show*, 1 *Hide* |
| `listHeader` | *List header* | `SingleLine.Text` | input | blank: the table's plural name | `label`, `blank`, `none` (in any case), or any other text |
| `placeholder` | *Placeholder* | `SingleLine.Text` | input | blank: "Look for" and the column's name, or "Select or search options" | Any text |
| `searchFrom` | *Search from* | `Enum` | input | 0 (*Default*) | 0 *Default*, 1 *1 character*, 2 *2 characters*, 3 *3 characters* |
| `searchDelay` | *Search delay (ms)* | `Whole.None` | input | blank: the environment setting | 250 to 3000; a number outside counts as the nearest end |
| `viewId` | *View* | `SingleLine.Text` | input | blank: the field's view on the form | A view ID (a GUID) |
| `fetchXml` | *FetchXML* | `Multiple` | input | blank | A FetchXML query on the lookup table |
| `searchColumns` | *Search columns* | `SingleLine.Text` | input | blank: the Quick Find view's columns | Up to 10 single line of text columns |
| `match` | *Match* | `Enum` | input | 0 (*Begins with*) | 0 *Begins with*, 1 *All words*, 2 *Contains* |
| `filterField` | *Filter by field* | `Lookup.Simple` | bound | blank | A lookup column of the form |
| `filterColumn` | *Filter column* | `SingleLine.Text` | input | blank | A lookup column of the lookup table |
| `filterChange` | *When the filter changes* | `Enum` | input | 0 (*Keep selections*) | 0 *Keep selections*, 1 *Remove selections that don't match* |
| `filterEmpty` | *When the filter is empty* | `Enum` | input | 0 (*Show all records*) | 0 *Show all records*, 1 *Show no records* |
| `filterValue1` to `filterValue3` | *Filter value 1* to *Filter value 3* | type group `values` | bound | blank | A column of the form |
| `extraFilter` | *Extra filter* | type group `text` | bound | blank | A text column that holds a FetchXML `<filter>` |
| `newButton` | *New* | `Enum` | input | 0 (*Default*) | 0 *Default*, 1 *Main form in a dialog*, 2 *Quick create form*, 3 *New window*, 4 *Hide*, 5 *Hide, and no strip at the bottom of the list* |
| `advancedLookup` | *Advanced lookup* | `Enum` | input | 0 (*Show*) | 0 *Show*, 1 *Hide*, 2 *Show, also when filtered* |
| `chipClick` | *Chip click* | `Enum` | input | 0 (*Open in the same window*) | 0 *Open in the same window*, 1 *Open in a new window*, 2 *Open in a dialog*, 3 *Nothing* |
| `showIcon` | *Table icons* | `Enum` | input | 0 (*Show*) | 0 *Show*, 1 *Hide* |
| `layout` | *Layout* | `Enum` | input | 0 (*Default*) | 0 *Default*, 1 *One per line*, 2 *Side by side* |
| `optionLimit` | *Option limit* | `Whole.None` | input | blank: 100 | 1 to 200; a number outside counts as the nearest end |

**Type groups.** `values`: `Lookup.Simple`, `OptionSet`, `MultiSelectOptionSet`, `TwoOptions`, `SingleLine.Text`,
`SingleLine.Email`, `SingleLine.Phone`, `SingleLine.URL`, `SingleLine.Ticker`, `SingleLine.TextArea`, `Multiple`,
`Whole.None`, `Decimal`, `FP`, `Currency`, `DateAndTime.DateOnly` and `DateAndTime.DateAndTime`. `text`:
`SingleLine.Text`, `SingleLine.TextArea` and `Multiple`.

**Input settings bound to a column.** The form designer can bind an input setting to a column, for example
*Maximum selections* to a whole number column, to set it per record. Such a setting never receives a cleared value:
when the column is cleared, the form keeps passing the old value until the record is reloaded.

## Appendix B. Web API requests

The control makes its requests through the platform (`context.webAPI`, `context.utils` and, for request 10,
`Xrm.WebApi`), in the user's session. `<table>` is the lookup table's logical name; the platform turns it into the
entity set name in the address. Answers marked "kept" stay in memory until the page reloads, shared by every
FlexLookup field on the page; a failed request is not kept, so the next attempt asks again.

| # | Request (function in `data.ts`) | Query | When |
| --- | --- | --- | --- |
| 1 | Table metadata, `utils.getEntityMetadata(<table>, <columns>)` (`loadTable`) | The primary id and name columns, display names, quick create, icon, and the type, targets and security of the columns the settings name | When the field starts or a setting changes. Kept, for each table and list of columns |
| 2 | `retrieveRecord("savedquery", <id>, ...)` (`loadView`) | `?$select=fetchxml,layoutxml,returnedtypecode,statecode` | The view of *View*, or else the field's view on the form, or else the default lookup view: without *FetchXML*, and with it in the choice modes with *Advanced lookup* = *Show, also when filtered*. Kept, for each view |
| 3 | `retrieveMultipleRecords("savedquery", ...)` (`defaultView`) | `?$select=savedqueryid&$filter=returnedtypecode eq '<table>' and querytype eq 64 and isdefault eq true and statecode eq 0&$top=1` | The default lookup view, when *View* is blank and the form gives no usable view. Kept, for each table |
| 4 | `retrieveMultipleRecords("savedquery", ...)` (`quickFind`) | `?$select=fetchxml&$filter=returnedtypecode eq '<table>' and querytype eq 4&$orderby=isdefault desc&$top=1` | Lookup mode with *Search columns* blank, for the Quick Find view's columns; then request 1 for those columns when their types aren't known yet. Kept, for each table |
| 5 | `retrieveMultipleRecords("organization", ...)` (`typeaheadSettings`) | `?$select=lookupcharactercountbeforeresolve,lookupresolvedelayms` | Lookup mode with *Search from* = *Default* or *Search delay (ms)* blank. Kept; after a failure, 2 characters and 250 ms apply |
| 6 | `retrieveMultipleRecords(<table>, "?fetchXml=...")` (`findRecords`) | The view's or the FetchXML's query, completed as below. `count` 25 in Lookup mode, *Option limit* + 1 in the choice modes; `page` and the paging cookie for a next page | Lookup mode: typing (after the search delay), Enter in the empty search box, the magnifier, **All records**, a click with *Open list on click* = *On* when no recent records show, the end of the list. Dropdown: when its list first opens; Radio buttons and Buttons: when the field starts; **More...** for the rest. Again when the filters change. Several pages in a row, 10 at most, while the pages bring too few new records |
| 7 | `retrieveMultipleRecords(<table>, "?fetchXml=...")` (`findByIds`) | The same query with `count="5000"` and an `in` condition on the primary id column | The records `GetRecentItems` returned; and, on a field with *FetchXML*, *Filter by field* or *Extra filter*, the records **New** or Advanced lookup returned, to add only those that match |
| 8 | `retrieveMultipleRecords(<table>, "?fetchXml=...")` (`loadExtras`) | The primary id and name and the *Chip text columns*, with an `in` condition on the ids | With *Chip text columns*, a selected record whose chip text isn't loaded, for example a saved one when the form opens. Kept 5 minutes; a record picked from the list brings its own; read again after a record opened in a dialog closes |
| 9 | `retrieveMultipleRecords(<table>, "?fetchXml=...")` (`mismatched`) | The primary id and name and the *Filter column*, with an `in` condition on the ids | *When the filter changes* = *Remove selections that don't match*, after *Filter by field* changes; again when the mouse or the focus comes back into the field after a failed check |
| 10 | `Xrm.WebApi.online.execute`, `GetRecentItems` (`recentIds`) | `entityNames` with the lookup table, the app's id, and 20 pinned and 20 unpinned items | Lookup mode with *Recent records* = *Show*: when the mouse or the focus enters the field, and when the list opens on an empty search box. Kept 60 seconds by each field |

Requests 1 to 4 find the field's view and columns when it starts or a setting changes. After a failure, the field
asks again after 2, 4, 8, 16 and 32 seconds, and whenever the mouse or the focus enters it. A setting they show to be
wrong, such as a missing or inactive view or a column the table doesn't have, stops the field with a note instead
([10](#10-debugging-and-troubleshooting)).

**How request 6 completes the query.** `buildFetch` in `data.ts`:

- removes `savedqueryid`, `top`, `page`, `count`, `paging-cookie` and `returntotalrecordcount` from `<fetch>`, then
  sets `count`, `page` and, for a next page, `paging-cookie`;
- adds an `<attribute>` for the primary id and name columns, the chip text columns and the row detail columns,
  unless the query has `<all-attributes>`;
- orders by the primary name column when the query has no order, then by the primary id column (unless the query
  already orders by it, or orders a `link-entity`);
- adds *Filter by field* as `<condition attribute="<Filter column>" operator="eq" value="<id>"/>`, then
  *Extra filter*, then the typed text as `<filter type="or" isquickfindfields="1">` with a `like` condition on each
  search column: `text%` for *Begins with*, `%text%` for *Contains*, more conditions for *All words*; `*` stands
  for `%`, and `[`, `%` and `_` are escaped.

Before that, the controller fills the tokens of *FetchXML* (`scoped`, `fillTokens`, [5.7](#57-filters)). A condition
whose token is empty is removed, as if true, unless *When the filter is empty* = *Show no records*, which sends no
request at all.

For example, take the Client table, whose lookup view lists the active clients with their name and Individual, and
whose Quick Find view searches the name. Typing "mi" in Lookup mode sends this query (formatted here):

```xml
<fetch version="1.0" output-format="xml-platform" mapping="logical" count="25" page="1">
  <entity name="contoso_client">
    <attribute name="contoso_clientid"/>
    <attribute name="contoso_name"/>
    <attribute name="contoso_individual"/>
    <filter type="and">
      <condition attribute="statecode" operator="eq" value="0"/>
    </filter>
    <order attribute="contoso_name" descending="false"/>
    <order attribute="contoso_clientid" descending="false"/>
    <filter type="or" isquickfindfields="1">
      <condition attribute="contoso_name" operator="like" value="mi%"/>
    </filter>
  </entity>
</fetch>
```

**Other platform calls.** The control also asks `utils.hasEntityPrivilege` for the Create privilege on the lookup
table (whether **New** shows) and, when a setting problem is shown, reads the metadata of `systemform` and asks for
the Write privilege on it (whether the note names the setting). It asks `Xrm.Utility.getGlobalContext().getCurrentAppProperties()` for the app's id
before the first `GetRecentItems`. With *Table icons* = *Show*, it loads the table's vector icon from
`/WebResources/<icon>`, outside the Web API. The forms and dialogs it opens are in [5.5](#55-new-records) and
[5.6](#56-more-and-advanced-lookup).

## Appendix C. Glossary

| Term | Meaning |
| --- | --- |
| **Advanced lookup** | The platform's dialog for finding records (`lookupObjects`). FlexLookup opens it from **More...** in the choice modes ([5.6](#56-more-and-advanced-lookup)) |
| **Bound property** | A manifest property with `usage="bound"`: the form designer binds it to a column of the form, the control reads the column's value and can write it back through `getOutputs`. FlexLookup's are *Lookup 1* to *Lookup 20*, *Filter by field*, *Filter value 1* to *3*, *Selections summary* and *Extra filter* |
| **Choice modes** | *Dropdown*, *Radio buttons* and *Buttons*: the display modes that show the records like a choice field (`choice.ts`) |
| **Chip** | A selected record in Lookup mode: a blue box with the table's icon, the record's chip text and a remove button |
| **Chip text** | The record's name and its *Chip text columns*, after a separator or in brackets |
| **Code component** | A control built with PCF: a TypeScript class compiled into `bundle.js`, described by a manifest, and stored in Dataverse as a custom control, here `kv_KV.FlexLookup` |
| **Dataverse** | The database behind model-driven apps: tables, columns and rows (records) |
| **Default lookup view** | The view a table uses for lookups (`savedquery` with `querytype` 64 and `isdefault` true) |
| **Display mode** | The setting that chooses the look: *Lookup*, *Dropdown*, *Radio buttons* or *Buttons* |
| **Entity set name** | The plural name a table has in Web API addresses, for example `savedqueries` |
| **FetchXML** | Dataverse's XML query language; views store their queries in it |
| **Field control** | A code component placed on one column of a form (`control-type="standard"`) |
| **Form designer** | The maker portal's form editor, where the control is added to a field and its settings are entered |
| **Input property** | A manifest property with `usage="input"`: a setting entered in the form designer, which can also be bound to a column |
| **Logical name** | The name of a table or column in code, in lower case, for example `contoso_name` |
| **Lookup column** | A column that refers to one record of another table (`Lookup.Simple`) |
| **Lookup table** | The table *Lookup 1* points to. Every lookup column of the field must point to it |
| **Managed, unmanaged** | The two kinds of package: unmanaged for development, where components can be changed, managed for test and production |
| **Manifest** | `FlexLookup/ControlManifest.Input.xml`: the control's name, version, properties, resources and features, written by `scripts/manifest.py` |
| **Native lookup** | The platform's own lookup control, in its new look, which the Lookup mode matches |
| **Option limit** | The most records the choice modes list before **More...**: *Option limit*, 1 to 200, 100 when blank |
| **Paging cookie** | A marker Dataverse returns with a page of results; FlexLookup sends it back to get the next page |
| **PCF** | Power Apps component framework, the framework for code components |
| **Popover** | An element the browser shows in its top layer, above the rest of the page. FlexLookup's open list is one where the browser supports popovers (`showLayer` in `ui.ts`) |
| **Publish all customizations** | The maker portal command that publishes every pending change, and the only one that updates the control's registration |
| **Publisher, prefix** | The owner of a solution's components. Its prefix (`kv`) starts their names, and its choice value prefix (72720) the values of the choices it creates |
| **Quick Find view** | A table's view for searches (`querytype` 4); its `isquickfindfields` conditions name the columns searched |
| **Recent records** | The records the user opened recently in the app, from `GetRecentItems`, listed first when the empty search box is clicked |
| **Registration** | What Dataverse keeps of the control: its manifest, its list of settings, and its files under `cc_KV.FlexLookup/` |
| **resx** | A resource file of texts in one language: here the settings' names and descriptions, `FlexLookup.1033.resx` and `FlexLookup.1036.resx` |
| **Same-version rule** | Importing a package with the installed version doesn't replace the control's files ([2.6](#26-the-same-version-rule)) |
| **Settings key** | `Settings.key`: every setting as JSON; when it changes, the controller gives the field a new view |
| **Solution** | The package Dataverse moves customizations in: here `FlexLookup`, version 1.0.26.0 |
| **Tabster** | The keyboard library of the form page. It handles Tab before other code ([6.3](#63-focus-and-the-forms-keyboard-library)) |
| **Token** | `{value1}` to `{value3}`, `{currentuser}` and `{recordid}` in *FetchXML*, replaced by values before each request |
| **Type group** | A set of column types one property accepts: `values` (17 types) and `text` (3) |
| **Web API** | Dataverse's OData REST interface, under `/api/data/`, which `context.webAPI` calls |
| **Web resource** | A file stored in Dataverse and served to the browser. The control's files are web resources under `cc_KV.FlexLookup/` |
