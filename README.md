# FlexLookup

A Power Apps component framework (PCF) field control for model-driven apps on Dataverse. It lets one field hold several
records of one table. The selection is stored in up to 20 lookup columns of the form's table, all pointing to the same
table. A form that needs *Client*, *Client 2* and *Client 3* then shows one field instead of three, and the data stays
in ordinary lookup columns that views, filters and flows use as they are.

The field looks and behaves like the platform's new native lookup: chips with the table's icon, a search box, a list
headed by the table's plural name, recent records and **New**. It can also show the records like a choice field: as a
dropdown, radio buttons or buttons. The control is placed on the field of the first lookup column; the fields of the
other lookup columns stay on the form in a hidden section.

![FlexLookup picking three clients: one from the recent records, two by typing](docs/images/demo.gif)

| Item | Value |
| --- | --- |
| Control | `KV.FlexLookup`, display name *FlexLookup*, version 1.0.25. Solution component `kv_KV.FlexLookup`; the control's files are stored as web resources under `cc_KV.FlexLookup/` |
| Solution | `FlexLookup` (*FlexLookup*), version 1.0.25.0, as a managed package (`FlexLookup_managed.zip`) and an unmanaged one (`FlexLookup_unmanaged.zip`). See [Download](#download) |
| Publisher | `KV`, prefix `kv`, choice value prefix 72720 |
| Display modes | *Lookup* (the default), *Dropdown*, *Radio buttons* and *Buttons*. See [Display modes](#display-modes) |
| Languages | English and French: the field's texts follow the user's language, and other languages get English |
| Documentation | [Developer guide](docs/developer-guide.md): how the control is built and how to change it (also as [Word](docs/FlexLookup%20-%20Developer%20Guide.docx))<br>[Technical reference (Word)](docs/FlexLookup%20-%20Technical%20Reference.docx): this README as a Word document |
| License | [MIT](LICENSE) |

When the environment already has a publisher with the unique name `KV`, the import uses it.

## Contents

* [Features](#features) and [screenshots](#screenshots)
* [Download](#download)
* [Install](#install): [requirements](#requirements), [managed or unmanaged](#managed-or-unmanaged),
  [import the solution](#import-the-solution), [prepare the lookup columns](#prepare-the-lookup-columns),
  [add the control to a form](#add-the-control-to-a-form) and [security roles](#security-roles)
* [Display modes](#display-modes): [Lookup](#lookup), [Dropdown](#dropdown), [Radio buttons](#radio-buttons) and
  [Buttons](#buttons)
* [Settings](#settings), including [the lookup columns](#lookup-columns),
  [display mode and layout](#display-mode-and-layout), [selected records](#selected-records), [the list](#the-list),
  [searching](#searching), [choosing the records offered](#choosing-the-records-offered),
  [Dropdown, Radio buttons and Buttons](#dropdown-radio-buttons-and-buttons),
  [the selections summary](#selections-summary) and [examples](#examples)
* [Keyboard and accessibility](#keyboard-and-accessibility)
* [Messages](#messages), [Upgrade](#upgrade), [Uninstall](#uninstall) and [Troubleshooting](#troubleshooting)
* [Limitations](#limitations)
* [How it works](#how-it-works), [Repository layout](#repository-layout) and [Build](#build)
* [Developer guide](docs/developer-guide.md): how the control is built and how to change it (also as a
  [Word document](docs/FlexLookup%20-%20Developer%20Guide.docx))
* [License](#license)

## Features

* **One field instead of several lookups.** The selection is kept in up to 20 lookup columns of the record (*Lookup 1*
  to *Lookup 20*), all pointing to the same table: the first record in the first column, the second in the second,
  and so on. Removing a record moves the ones after it up one column. See
  [How a selection is stored](docs/developer-guide.md#12-how-a-selection-is-stored).
* **Four display modes.** *Lookup* looks and behaves like the platform's new lookup. *Dropdown* shows the records like
  a choice field, and *Radio buttons* and *Buttons* show them on the form itself. See [Display modes](#display-modes).
* **The native lookup's look and keyboard.** In Lookup mode, the selected records are blue chips with the table's
  icon. The list is headed by the table's plural name, shows the typed letters in bold and more columns under each
  record, and ends with **New**. Chips that don't fit on one line go behind "+N". While the list is open, Tab goes
  round the field and the list until Escape closes it.
* **Recent records.** A click in the empty search box first lists the records the user opened recently in the app,
  with an **All records** switch (*Recent records*).
* **One record or several.** While only one record fits, because the field has one lookup column or a limit of one,
  the field acts as a single lookup or a single choice, and a pick replaces the record. Otherwise users pick several,
  one at a time or with check boxes in the list (*Checkboxes*).
* **Search settings.** In Lookup mode, the search starts after 1, 2 or 3 characters or as the environment says
  (*Search from*), after the pause you set (*Search delay (ms)*). It looks in up to 10 single line of text columns or
  in those of the table's Quick Find view (*Search columns*), from the start of a column, by all words in any order, or
  anywhere in it (*Match*).
* **Choose the records offered.** A view or a FetchXML query picks and orders them (*View*, *FetchXML*). The
  query can take values from columns on the form (`{value1}` to `{value3}`, from *Filter value 1* to *Filter value 3*),
  the current user (`{currentuser}`) and the record (`{recordid}`). Another lookup on the form can filter them like a
  parent (*Filter by field*, *Filter column*), and a form script can add a filter of its own (*Extra filter*).
* **Chip text.** Each chip can show up to 5 more columns after the record's name: "Contoso - Pat Morgan" or
  "Contoso (Pat Morgan, Seattle)" (*Chip text columns*, *Chip text format*, *Chip text separator*).
* **Limits that follow the record.** *Maximum selections* takes a number, or a whole number column that a business
  rule or a script sets per record. *Hidden lookup columns* can stop the field before the first lookup column whose
  field a business rule hides on the form. Records already above a lowered limit are kept.
* **New records.** In Lookup mode, **New** opens the quick create form, or the main form in a dialog when the table
  doesn't allow quick create. It fills in the parent from *Filter by field*, and adds the saved record to the field
  when it matches the field's filter (*New*).
* **Advanced lookup.** In Dropdown, Radio buttons and Buttons, **More...** opens Advanced lookup when there are more
  records than *Option limit*, also with the field's filter if you choose (*Advanced lookup*). It never adds more
  records than the field has room for.
* **Selections summary.** A text column can receive the chip text of the selected records, separated by semicolons,
  each time someone changes the selection (*Selections summary*).
* **Opens the records.** A click on a chip opens its record in the same window, a new window or a dialog, or does
  nothing (*Chip click*).
* **Follows security and form rules.** A lookup column the user can't read shows `********` and makes the field
  read-only. A change that needs a column the user can't update, or a column whose field is locked on the form, is
  refused with a note. In the bulk edit form, which changes several records at once, the field is read-only.
* **Setup messages.** A binding or a setting that can't work makes the field read-only with a message. People who can
  change forms also see which setting is wrong and why.
* **Main and quick create forms.** FlexLookup works on both. A form script that sets one of its lookup columns with
  `setValue` redraws the field at once.
* **Requests when needed.** Lookup mode reads records when someone types or browses, and the recent records when the
  pointer or the focus enters the field. The Dropdown loads its options when its list first opens. Table and view
  definitions are kept for the page and shared by the fields that use them.
* **Accessible.** Every mode works with the keyboard alone and has screen reader names and announcements like the
  native lookup's. FlexLookup follows Windows high contrast, right-to-left languages, the app's theme colours and the
  system's reduced motion setting.
* **English and French.** The field's texts follow each user's language, and the settings have English and French
  names and descriptions in the form designer.

## Screenshots

These pictures show Lookup mode on a field that holds clients. *Chip text columns* adds a column of each client, a
person's name, to its chip. The other modes are pictured under [Display modes](#display-modes).

**Search.** Typing "co" lists the matching clients under the table's plural name, with the typed letters in bold, each
client's Individual under its name and **New** at the bottom.

![FlexLookup in Lookup mode: "co" typed in the search box lists the matching clients, the typed letters in bold](docs/images/lookup-search.png)

**Selected records.** Three clients as chips, each with the table's icon, its chip text and an × to remove it. The
search row under them shows `---` until the pointer is over the field or the field has the focus.

![Three selected clients as chips, with the search row under them](docs/images/lookup-idle.png)

**Recent records.** A click in the empty field lists the clients the user opened recently in the app, under
"Recent Clients", with the **All records** switch and **New**.

![The recent records list with the All records switch](docs/images/lookup-recent.png)

**Check boxes.** With *Checkboxes* On, Enter in the empty search box lists every record with a check box. The heading
says "2 of 4 selected", and "+1" in the field stands for the chip that doesn't fit on the first line.

![The list with check boxes, 2 of 4 selected](docs/images/lookup-checkboxes.png)

**Many records.** Six selected clients: the chips that don't fit on the first line are counted on "+4", which shows
them all.

![Two chips and +4](docs/images/lookup-more.png)

**Read-only.** The chips without the × and without the search row.

![A read-only field](docs/images/lookup-readonly.png)

**French.** The recent records for a French-speaking user: the search box, the heading, the **All records** switch
and **New** follow the user's language.

![The recent records list for a French-speaking user](docs/images/lookup-french.png)

## Download

The solution packages are attached to each release on the [Releases](../../releases) page:

| File | Use |
| --- | --- |
| `FlexLookup_unmanaged.zip` | The solution, unmanaged: for development environments |
| `FlexLookup_managed.zip` | The solution, managed: for test and production environments |
| `README.txt` | Release notes and the SHA-256 checksums of the zip files |
| `FlexLookup-Technical-Reference.docx` | This README as a Word document: installation, settings, messages, upgrade and troubleshooting |
| `FlexLookup-Developer-Guide.docx` | The [developer guide](docs/developer-guide.md) as a Word document: how the control is built and how to change it |

Take the managed package for test and production environments and the unmanaged one for development (see
[Managed or unmanaged](#managed-or-unmanaged)). The file names carry no version number; the version is inside the
solution. To build the packages from source, see [Build](#build).

## Install

Import the solution, prepare the lookup columns, then add the control to a form. Users need no extra role (see
[Security roles](#security-roles)).

### Requirements

* Model-driven apps on Dataverse, Dynamics 365 apps included. FlexLookup works on main forms and on quick create
  forms.
* On the form's table, one lookup column for each record the field should hold, up to 20, all pointing to the same
  table (see [Prepare the lookup columns](#prepare-the-lookup-columns)).
* A browser the apps support. The control is built for Edge and Chrome 111 or later, Firefox 121 or later and Safari
  16.4 or later.
* To install and set it up, a user who can import solutions and customize forms.

### Managed or unmanaged

* **Managed** (`FlexLookup_managed.zip`): for test and production environments.
* **Unmanaged** (`FlexLookup_unmanaged.zip`): for development environments. After the import, select
  **Publish all customizations**.

Use one kind per environment. To ship FlexLookup inside your own solution, import the unmanaged package into the
development environment and add the existing custom control `kv_KV.FlexLookup` to your solution; the control's files
are stored as web resources under `cc_KV.FlexLookup/`.

To replace an installed copy, import a package with a higher version: a package with the same version doesn't replace
the control's files (see [Upgrade](#upgrade)).

### Import the solution

1. Go to [Power Apps](https://make.powerapps.com) and select the environment. Select **Solutions** (1), then
   **Import solution** (2).

   ![The Solutions page with the Import solution command](docs/images/import-1-solutions.png)

2. In the **Import a solution** panel, select **Browse**.

   ![The Import a solution panel with Browse](docs/images/import-2-browse.png)

3. Select `FlexLookup_managed.zip` or `FlexLookup_unmanaged.zip`, then **Next**.
4. Check the details, then select **Import**.
5. Wait until the import finishes. The list of solutions then shows *FlexLookup*.
6. After an unmanaged import, select **Publish all customizations** in the toolbar of the **Solutions** page. Only
   this command updates the control's registration, its list of settings: publishing a form doesn't.

### Prepare the lookup columns

FlexLookup keeps each selected record in a lookup column of the form's table. Create one for each record the field
should hold, up to 20. For a field that holds up to three clients:

| Display name | Name | Related table |
| --- | --- | --- |
| Client | `contoso_client` | Client |
| Client 2 | `contoso_client2` | Client |
| Client 3 | `contoso_client3` | Client |

* **One table, the same for all.** Every column must point to the table of the first one, and to that table only. A
  column that can point to several tables, such as a customer or regarding column, can't be used.
* **Names people know.** The field uses the display names of these columns in its messages, such as "You don't have
  permission to change Client 2." In a field that can hold only one record, the empty search box says "Look for
  Client", with the first column's display name.
* **Requiredness comes from these columns.** To ask for at least one record, make the first column required
  (*Business required*). The field then also tells screen readers that it's required.
* **Values already there show as they are.** A record that already has values in these columns shows each record
  once. Nothing is rewritten until someone changes the selection; FlexLookup then writes the records in order from the
  first column, without gaps.
* **Room for more later.** To let the field hold more records, create another column and bind it to the next free
  *Lookup* setting (see [Lookup columns](#lookup-columns)).

### Add the control to a form

1. In Power Apps, open the form's table, select **Forms**, and open the main form or the quick create form in the form
   designer.
2. Add the first lookup column (`contoso_client`) where the field should show, if it isn't on the form yet, and select
   its field.
3. In the field's properties, under **Components**, select **+ Component**, then **FlexLookup**. When it isn't listed,
   select **Get more components**, select **FlexLookup** there, then **Add**.
4. *Lookup 1* is already bound to the field's column. Bind *Lookup 2* to the second column (`contoso_client2`),
   *Lookup 3* to the third, and so on, in order and without gaps. Leave the other *Lookup* settings empty.
5. Choose the other settings (see [Settings](#settings)); *Display mode* chooses one of the
   [display modes](#display-modes). Choose where the control is used (Web, Mobile, Tablet), then select **Done**.
6. Put the fields of the other lookup columns in a section of their own, and hide the section. Keep the fields
   themselves visible and unlocked:
   * with *Hidden lookup columns* = *Stop at the first hidden one*, the field stops before the first of these fields
     that is hidden, so a business rule can lower the limit by hiding one;
   * FlexLookup doesn't change a column whose field is locked on the form. It says "Client 2 can't be changed on this
     form." instead.
7. **Save** and **Publish** the form.
8. Open a record. The app can keep the previous form and control for a few minutes after a publish: if the field
   doesn't show FlexLookup yet, reload the page after about 5 minutes.

If the field shows "Bind Lookup 1 to Lookup 20 in order, to different lookup columns of the same table.", check
step 4 and the columns (see [Messages](#messages)).

### Security roles

The solution adds no security role. FlexLookup works with the privileges users already have:

| To | Users need |
| --- | --- |
| Search and list the records, and show the chip text | Read on the lookup table |
| Change the selection and save it | Write on the record (Create on a new one), Append on the form's table and Append To on the lookup table |
| Create a record with **New** | Create on the lookup table. Without it, **New** doesn't show |

FlexLookup also follows column security:

* A user who can't read one of the lookup columns sees `********` for its record, and the field is read-only.
* A user who can't update a lookup column can still make changes that leave that column as it is. A change that needs
  it is refused with the note "You don't have permission to change Client 2."
* When column security keeps a user from updating the *Selections summary* column, that user can't change the
  selection either.

## Display modes

*Display mode* sets how the field looks. Every mode keeps the selection the same way, in the lookup columns, so you can
change the mode at any time without touching the data.

| Mode | What users see | Use it for |
| --- | --- | --- |
| *Lookup* (the default) | Chips and a search box, like the native lookup. The list opens when they click, type or browse | Tables of any size that people search |
| *Dropdown* | One box with the selected records, like a choice field. A list opens from it | A short list picked like a choice, on one line |
| *Radio buttons* | The records on the form itself: radio buttons, or check boxes when the field can hold several | A few records, all in view |
| *Buttons* | The records on the form itself, as toggle buttons | A few records with short names |

Settings whose description starts with "Lookup mode only" apply to Lookup mode. *Option limit* and
*Advanced lookup* apply to Dropdown, Radio buttons and Buttons, and *Layout* to Radio buttons and Buttons. The other
settings apply to all four; in Dropdown, Radio buttons and Buttons, each record shows its chip text (see
[Settings](#settings)).

### Lookup

The default, and the closest to the native lookup (see the [screenshots](#screenshots)).

* The selected records are blue chips in a grey box, each with the table's icon, its chip text and an × to remove it.
  Under them, the search row holds the search box and the magnifier.
* A click in the empty search box lists the records the user opened recently in the app, when there are any;
  otherwise the list says "Type to search or press Enter to browse" (with *Open list on click* On, it lists every
  record). Typing lists the records that match, with the typed letters in bold. Enter in the empty search box lists
  every record, and the magnifier lists the records for the text typed, or every record. The list loads 25 records at
  a time as it scrolls.
* The list is headed by the table's plural name. Each record shows the table's icon and its name, with the other
  columns of the view or query under it (or those of *Row details*): the first one, and an arrow for the others.
  **New** sits at the bottom.
* In a field that can hold several records, a click on a record adds it and closes the list, and the records already
  selected are left out of the list. With *Checkboxes* On, each record has a check box, the list stays open while
  records are ticked and unticked, and the heading says how many are selected, for example "2 of 4 selected".
* While only one record fits, the field looks and acts like a single lookup: the record and the magnifier on one line,
  "Look for Client" in the empty search box, and a pick replaces the record.
* Once a field that can hold several records is full, **New** goes, and so does the search row unless *Checkboxes*
  is On. Remove a record to add another.
* A read-only field shows the chips without the × and without the search row.

Use it for tables with many records, and when people find records by typing. Unlike the native lookup, the list has no
**Advanced lookup** link.

### Dropdown

![The Dropdown open on a field that can hold several records](docs/images/dropdown.png)

Like a choice field: a grey box shows the selected records, separated by commas, or `---` when the field is empty. An
empty box shows a chevron; a box with records shows a clear button (×) instead.

* The list opens under the box, or above it when it doesn't fit under it and there's more room above. It lists the
  first *Option limit* records (100 by default) of the view or FetchXML query, in its order. Records the field holds
  that aren't among them come first.
* In a field that can hold several records, each record has a check box, and the list stays open while records are
  ticked and unticked. Once the field is full, the other records are greyed out.
* While only one record fits, the list starts with `---`, which empties the field, and the selected record has a check
  mark. A pick closes the list.
* **More...** at the end opens Advanced lookup when there are more records (see
  [Dropdown, Radio buttons and Buttons](#dropdown-radio-buttons-and-buttons)).
* The records load when the list first opens. Letters typed on the field open the list and move to the next record
  that starts with them.

Use it for a short list that people pick from like a choice, when the field should take one line on the form.

### Radio buttons

![Radio buttons on a field with one lookup column, with None and More...](docs/images/radio.png)

The first *Option limit* records of the view or FetchXML query show on the form itself, one per line by default
(*Layout*). They load when the form opens.

* With one lookup column, or while only one record fits, they're radio buttons: a click picks a record in place of the
  one chosen before, and **None** empties the field. The arrow keys move and pick.
* In a field that can hold several records, they're check boxes. Once the field is full, the other records are greyed
  out. A record the field holds that isn't among the records shown, for example one past *Option limit*, comes first:

  ![Radio buttons with three lookup columns: check boxes, a selected record past the option limit first](docs/images/checklist.png)

* **More...** after the records opens Advanced lookup when there are more records.

Use it for a few records that people should see without opening anything.

### Buttons

![Buttons on a field that can hold several records: the selected ones filled](docs/images/buttons.png)

The records show as buttons, side by side by default (*Layout*), and the selected ones are filled. As in Radio buttons,
the records load when the form opens, and **More...** at the end opens Advanced lookup when there are more.

* With one lookup column, or while only one record fits, a click on a button picks its record, and a click on the
  selected button empties the field. The arrow keys move and pick, and Delete empties the field.
* In a field that can hold several records, each button turns its record on or off. Once the field is full, the other
  buttons are greyed out.

Use it for a few records with short names, picked with one click.

## Settings

You set FlexLookup up in the form designer, in the properties of the FlexLookup component on the field of *Lookup 1*
(see [Add the control to a form](#add-the-control-to-a-form)). The form designer shows each setting with a short
description, in English or French.

* *Lookup 1* to *Lookup 20*, *Filter by field*, *Filter value 1* to *Filter value 3*, *Selections summary* and *Extra
  filter* are bound to columns of the form's table. *Lookup 1* is required; every other setting is optional.
* *Maximum selections* takes a number, or a whole number column for a limit per record.
* The other settings take a value that you type or choose from a list.

With the defaults, the field looks and behaves like the platform's new lookup, and holds as many records as there are
bound lookup columns. A setting that can't work, such as a column that doesn't exist, makes the field read-only with
"A FlexLookup setting is not valid. Check the view, FetchXML, column and filter settings."; people who can change
forms also see which setting is wrong and why (see [Messages](#messages)). The form designer lists the settings of the
control's registration, which only **Publish all customizations** updates: if a setting described here is missing,
see [Upgrade](#upgrade).

The table lists the settings in the order the control declares them.
[Appendix A](docs/developer-guide.md#appendix-a-settings-reference) of the developer guide gives each setting's name in
the manifest, its type and its values.

| Setting | Modes | Default |
| --- | --- | --- |
| [*Lookup 1*](#lookup-columns) | All | Required: the lookup column of the field the control is on |
| [*Lookup 2* to *Lookup 20*](#lookup-columns) | All | Not bound |
| [*Display mode*](#display-mode-and-layout) | All | *Lookup* |
| [*Maximum selections*](#selected-records) | All | Blank: as many records as there are lookup columns |
| [*Hidden lookup columns*](#selected-records) | All | *Fill them* |
| [*Chip text columns*](#selected-records) | All | Blank: the name only |
| [*Chip text format*](#selected-records) | All | *Separator: Name - Detail* |
| [*Chip text separator*](#selected-records) | All | Blank: " - ", or ", " inside brackets |
| [*Selections summary*](#selections-summary) | All | Not bound |
| [*Row details*](#the-list) | Lookup | Blank: the columns of the view or FetchXML |
| [*+N*](#selected-records) | Lookup | *On* |
| [*Checkboxes*](#the-list) | Lookup | *Off* |
| [*Search row*](#the-list) | Lookup | *Always* |
| [*Magnifier*](#the-list) | Lookup | *With the search row* |
| [*Open list on click*](#the-list) | Lookup | *Off* |
| [*Recent records*](#the-list) | Lookup | *Show* |
| [*List header*](#the-list) | Lookup | Blank: the table's plural name |
| [*Placeholder*](#the-list) | Lookup | Blank: "Look for" and the column's name, or "Select or search options" |
| [*Search from*](#searching) | Lookup | *Default*: the environment's setting, or 2 characters |
| [*Search delay (ms)*](#searching) | Lookup | Blank: the environment's setting, or 250 |
| [*View*](#choosing-the-records-offered) | All | Blank: the field's view on the form |
| [*FetchXML*](#choosing-the-records-offered) | All | Blank |
| [*Search columns*](#searching) | Lookup | Blank: the columns of the table's Quick Find view |
| [*Match*](#searching) | Lookup | *Begins with* |
| [*Filter by field*](#choosing-the-records-offered) | All | Not bound |
| [*Filter column*](#choosing-the-records-offered) | All | Blank |
| [*When the filter changes*](#choosing-the-records-offered) | All | *Keep selections* |
| [*When the filter is empty*](#choosing-the-records-offered) | All | *Show all records* |
| [*Filter value 1* to *Filter value 3*](#choosing-the-records-offered) | All, with *FetchXML* | Not bound |
| [*Extra filter*](#choosing-the-records-offered) | All | Not bound |
| [*New*](#the-list) | Lookup | *Default* |
| [*Advanced lookup*](#dropdown-radio-buttons-and-buttons) | Dropdown, Radio buttons, Buttons | *Show* |
| [*Chip click*](#selected-records) | Lookup | *Open in the same window* |
| [*Table icons*](#selected-records) | Lookup | *Show* |
| [*Layout*](#display-mode-and-layout) | Radio buttons, Buttons | *Default* |
| [*Option limit*](#dropdown-radio-buttons-and-buttons) | Dropdown, Radio buttons, Buttons | Blank: 100 |

### Lookup columns

FlexLookup keeps the selection in lookup columns of the form's table, one record per column. *Lookup 1* is the column
of the field the control is on. Bind *Lookup 2*, *Lookup 3* and so on to the next columns, as many as the field should
hold, up to *Lookup 20* (see [Prepare the lookup columns](#prepare-the-lookup-columns)).

* Bind them in order, without skipping one. The field uses *Lookup 1* up to the last bound one.
* Bind each to a different lookup column that points to one table only (not a customer or regarding column): the
  table of *Lookup 1*.
* Keep the fields of *Lookup 2* to *Lookup 20* on the form, in a hidden section, and don't lock them. While one is
  locked on the form, a change that needs it is refused with "&lt;column&gt; can't be changed on this form."
* With *Lookup 1* alone, the field holds one record, as a single lookup does.

A binding that breaks these rules makes the field read-only with "Bind Lookup 1 to Lookup 20 in order, to different
lookup columns of the same table." (see [Messages](#messages)).

**How the selection is stored.** The first record goes in *Lookup 1*, the second in *Lookup 2*, and so on. Removing a
record moves the ones after it up one column, so the selection never has a gap. FlexLookup sets only the columns whose
value changes, and the form saves them with the record. Values written elsewhere show as they are: an empty column is
skipped and a record held twice shows once, until someone changes the selection and FlexLookup writes it back in
order.

**Column security.** A lookup column that the user can't read shows as `********` and makes the field read-only. A
change that needs a column the user can't update is refused with "You don't have permission to change
&lt;column&gt;."; changes that leave that column as it is still work. When the user can update none of the columns,
the field is read-only.

### Display mode and layout

*Display mode* sets how the field looks (see [Display modes](#display-modes)):

* *Lookup* (default): like the platform's new lookup, with chips, a search box and a list that searches as the user
  types.
* *Dropdown*: like a choice field, with check boxes in the list when the field can hold several records.
* *Radio buttons*: a radio button per record, or a check box per record when the field can hold several.
* *Buttons*: a toggle button per record; the selected ones are filled.

Dropdown, Radio buttons and Buttons list the records of the view or FetchXML, in its order and up to *Option limit*,
without a search box. The display mode changes only the look: the records stay in the same lookup columns, and the
settings marked All in the [table](#settings) apply in every mode.

*Layout* applies to Radio buttons and Buttons. *Default* puts radio buttons one per line and buttons side by side.
*One per line* and *Side by side* set it for both. Side by side, the options wrap onto more lines when they don't fit.

### Selected records

*Maximum selections* is the most records the field can hold, from 1 to the number of lookup columns. Blank uses every
lookup column. A larger number counts as the number of lookup columns, and 0 or less as 1.

* Bind it to a whole number column to set the limit per record, for example with a business rule. The form doesn't
  pass a cleared value on: when that column is cleared, the field keeps the last limit until the record is loaded
  again. To lift the limit, set the column to the number of lookup columns instead of clearing it.
* When a field that can hold several records reaches its limit, it takes no more. In Lookup mode, the search row
  goes, or, with *Checkboxes* On, the list stays and its other rows are greyed out. In the other modes the options
  that aren't selected are greyed out. **New** and Advanced lookup are hidden.
* Records above the limit, for example after the limit was lowered, are kept. They can be removed, and nothing can be
  added until the field is below the limit.
* While only one record fits and the field holds at most one, it acts as a single lookup: a pick replaces the record,
  and the empty search box says "Look for &lt;column&gt;". Radio buttons then offer "None", and the Dropdown "---",
  to clear it.
* The limit applies to what people pick in this field. Form scripts, flows and imports can still fill every lookup
  column.

*Hidden lookup columns* lets the form decide how many records fit:

* *Fill them* (default): the field uses every bound lookup column, whatever the form shows.
* *Stop at the first hidden one*: the field stops before the first of *Lookup 2* to *Lookup 20* whose field is on the
  form but hidden, for example by a business rule. With the field of *Lookup 3* hidden, it holds two records. Put the
  fields of *Lookup 2* to *Lookup 20* in a hidden section and leave the fields themselves visible, so that only your
  rules and scripts hide them. FlexLookup checks when the form updates the field, when the pointer or the focus
  enters it, and before each pick. It applies on the record's main form and in quick create forms. Records above this
  limit are kept, as with *Maximum selections*, and with both settings the smaller limit applies.

*Chip text columns* adds columns of each record after its name: "Contoso - Pat Morgan" shows the client Contoso and
the value of its Individual column. Enter up to 5 logical names of columns of the lookup table, separated by commas
or semicolons.

* The values show as Dataverse formats them: a lookup shows the name of its record, a choice its label. Empty values
  are left out, so a record with none shows its name alone.
* The text shows on the chips, in the options of the other modes, in the Dropdown's box, and in the
  [Selections summary](#selections-summary). The rows of the Lookup list show the name, with
  [*Row details*](#the-list) under it.
* FlexLookup reads these columns with the records it lists, and in one request for the records already in the field.
  The values of that request are shared for 5 minutes by the FlexLookup fields on the page that show the same columns,
  and read again after a chip opened its record in a dialog. Each column makes these reads bigger.

*Chip text format* sets how the columns follow the name. *Separator: Name - Detail* (default) puts the separator
between the name and each column. *Brackets: Name (Detail)* puts the columns in brackets after the name, with the
separator between them. *Chip text separator* is that separator: blank gives " - ", or ", " inside brackets. A comma
or a semicolon entered there gets a space after it, and any other text a space on each side.

| Chip text columns | Chip text format | Chip text separator | Chip |
| --- | --- | --- | --- |
| `contoso_individual` | *Separator: Name - Detail* | Blank | Contoso - Pat Morgan |
| `contoso_individual, contoso_city` | *Brackets: Name (Detail)* | Blank | Contoso (Pat Morgan, Seattle) |
| `contoso_individual, contoso_city` | *Separator: Name - Detail* | `;` | Contoso; Pat Morgan; Seattle |
| `contoso_individual` | *Separator: Name - Detail* | `/` | Contoso / Pat Morgan |

![Chip text format Brackets with two chip text columns: Contoso (Pat Morgan, Seattle)](docs/images/lookup-brackets.png)

*+N* applies in Lookup mode to a field that can hold several records. *On* (default) keeps the chips on one line, as
the native lookup does: the chips that don't fit are counted on a "+N" button at the end of the line, which shows them
all, with an arrow to fold them again. *Off* shows every chip, and the field grows to hold them.

*Chip click* sets what a click on a chip does in Lookup mode:

* *Open in the same window* (default): the record opens in place of the form.
* *Open in a new window*.
* *Open in a dialog*: the record opens in a dialog over the form, and the chip text is read again when the dialog
  closes. Where the app can't open dialogs, the record opens in a new window.
* *Nothing*: the chips are plain text.

Except with *Nothing*, Ctrl+click (Cmd+click on a Mac), Shift+click and a middle click open a new window, Enter opens
the chip that has the focus, and chips open in read-only fields too.

*Table icons* applies to Lookup mode. *Show* (default) puts the table's icon on the chips and on the rows of the
list, as the native lookup does: the table's own icon when it has one, the platform's standard icon otherwise.
*Hide* leaves the icons out.

### The list

These settings shape the list of Lookup mode, which opens under or above the field (see [Lookup](#lookup)).

*Row details* sets the lines under each record's name:

* Blank (default): the columns of the view, or of the `<attribute>` elements of *FetchXML*, without the name. Columns
  of a `<link-entity>` show when it has an alias.
* Up to 5 logical names of columns of the lookup table, separated by commas or semicolons, in the order to show.

The first value shows under the name. When there are more, an arrow at the end of the row shows the others, as does
the Right arrow key; the Left arrow key hides them again. Empty values are left out, and a value that matches the typed
text comes first.

*Checkboxes* applies while the field can hold several records:

* *Off* (default): as in the native lookup, a click on a record adds it and closes the list, and the records already
  selected are left out of the list.
* *On*: each record has a check box. A click ticks or unticks it and the list stays open, so several records can be
  picked in one go. The selected records stay in the list, ticked, and the heading says how many are selected, for
  example "2 of 4 selected" ("5 selected" while the field holds more than its limit). At the limit, the other rows
  are greyed out.

While the list shows search results or every record, Enter in the search box picks the first record. With
*Checkboxes* On, it ticks it, and never unticks it.

*Search row* sets when the search box shows under the chips: *Always* (default); *On hover*, while the pointer is over
the field, the field has the focus or its list is open; or *On click*, while the field has the focus or its list is
open. An empty field always shows the search box. *On hover* and *On click* apply while the field holds records and
can take more, or with *Checkboxes* On. While the search box is hidden, a click on an empty part of the field brings it
back and opens the list.

*Magnifier* sets where the magnifier shows while *Search row* hides the search box:

* *With the search row* (default): it shows and hides with the search box.
* *Always, in the bottom corner*: it stays at the end of the last row of chips, and moves down into the search box
  when that opens. A click on it lists the records. It's there for the mouse: the keyboard and screen readers use the
  magnifier of the search box.

*Open list on click* sets what a click in the empty search box shows. *Off* (default): "Type to search or press Enter
to browse", as in the native lookup. *On*: the records, at once; a click on an empty part of the field opens them too.
With *Recent records* = *Show*, the click first lists the recent records, when there are any.

*Recent records* = *Show* (the default) makes a click in the empty search box first list the records that the user
opened recently in the app, as the native lookup does; *Hide* turns this off. The list is headed "Recent" and the
table's plural name, for example "Recent Clients", and its **All records** switch shows every record. The full list
then has a **Recent records** switch to go back, except with *List header* = `none`, where the full list has no
heading bar. Enter in the empty search box also lists every record, and deleting
the typed text shows the recent records again.

* Up to 10 records, the most recently opened first.
* Left out: the records already in the field (with *Checkboxes* On they stay, ticked), the records that the view,
  *FetchXML* or the filters leave out, and the record the form shows.
* Recent records need the search box: a field that can hold one record and already holds it shows none, as the native
  lookup does, and neither does a read-only field or a full field without *Checkboxes*. Offline, or without recent
  records, the field acts as with *Hide*.
* FlexLookup asks Dataverse for them when the pointer or the focus enters the field, at most once a minute, and again
  after **New** or after a chip opened its record in a dialog.

*List header* sets the heading of the list:

* Blank (default): the table's plural name, for example "Clients".
* `label`: the field's label on the form.
* `blank`: the heading bar without text.
* `none`: no heading bar, except over recent records, where it holds the **All records** switch ("Recent Clients").
* Any other text: that text, and "Recent" followed by it over recent records.

`label`, `blank` and `none` work in any case. With *Checkboxes* On, the bar also shows the number selected.

*Placeholder* sets the text of the empty search box:

* Blank (default): "Look for" and the name of the *Lookup 1* column when the field can hold one record, as the native
  lookup says, or "Select or search options" when it can hold several.
* "Select or search options", or its French text: shows in each user's language, English or French. Case, accents and
  spaces don't matter.
* Any other text: shows as entered, in every language.

*New* sets what **New**, at the bottom of the list, opens:

* *Default*: the quick create form when the table allows quick create, otherwise the main form in a dialog.
* *Main form in a dialog*.
* *Quick create form*, or the main form in a dialog when the table doesn't allow quick create.
* *New window*: the main form in a new window. The new record isn't added to the field.
* *Hide*: no **New**. The strip at the bottom of the list stays, as in the native lookup.
* *Hide, and no strip at the bottom of the list*: the list ends after its last record. The strip comes back only to
  hold **More...**, which appears after a page fails to load, or when 10 pages in a row bring no new record while the
  list is too short to scroll.

**New** shows to users who can create records of the table, and hides once a field that can hold several records is
full. The quick create form gets the text typed in the search box as the new record's name (up to 100 characters).
With *Filter by field* set, every form gets its value in the new record's *Filter column*. A record saved in the
dialog or the quick create form is added to the field, if it matches the field's filters (see
[Choosing the records offered](#choosing-the-records-offered)).

### Searching

These settings apply to the search box of Lookup mode. The other modes don't search: they list the records of the
view or FetchXML.

*Search from* sets how many characters must be typed before the list searches:

* *Default*: the environment's setting (`lookupcharactercountbeforeresolve` in the organization table, from 1 to 10),
  or 2 when it has none.
* *1 character*, *2 characters* or *3 characters*.

Shorter text sends no request. The magnifier searches the typed text whatever its length, and Enter in the empty
search box lists every record. With *Match* = *All words* the longest word counts, and with *Contains* the text
without asterisks.

*Search delay (ms)* is how long the list waits after the last key before it searches, from 250 to 3000 milliseconds;
other numbers move into that range. Blank uses the environment's setting (`lookupresolvedelayms`, from 250 to 5000),
or 250 when it has none. Only the text typed last is searched.

*Search columns* sets the columns that the typed text is matched against; a record matches when one of them matches:

* Blank (default): the find columns of the table's Quick Find view, as the native lookup uses them. Text columns are
  searched as they are. Lookup, customer, owner, choice, status and status reason columns are searched by their name
  (the `<column>name` value), since Dataverse refuses a text search on the column itself. Columns of other types, such
  as number and date columns, are left out. Without find columns, the name is searched.
* Up to 10 logical names of single line of text columns of the lookup table, separated by commas or semicolons. List
  the name column too if typing should find names.

*Match* sets how the typed text finds records:

* *Begins with* (default): a search column begins with the text, as in the native lookup.
* *All words*: also finds records where each typed word begins one of the search columns, in any order. With the name
  and the Individual as search columns, "pat contoso" finds Contoso, whose Individual is Pat Morgan. Up to 5 different
  words count.
* *Contains*: the text can be anywhere in a search column. This is slower on large tables.

With any choice, an asterisk (`*`) stands for any text: "\*son" finds records with "son" anywhere in a search column.
The characters `%`, `_` and `[` match only themselves. The matching letters of each name are in bold.

### Choosing the records offered

By default, the field offers the records of its view on the form, in the view's order. *View* or *FetchXML* set the
query; *Filter by field*, the filter values and *Extra filter* narrow it while the form is open. All of them apply
together, with the typed text, to the list of every mode, to the recent records, and to Advanced lookup where it can
apply them (see [Dropdown, Radio buttons and Buttons](#dropdown-radio-buttons-and-buttons)).

*View* is the ID of a system view of the lookup table, with or without braces. The list follows the view's filters and
sort order, and shows its columns as [*Row details*](#the-list).

* Blank (default): the field's view on the form, or the table's default lookup view when that one can't be used.
* The view must exist, be a view of the lookup table, and be active. Otherwise the field shows a setting error.
* Set *View* or *FetchXML*, not both.

*FetchXML* is a query on the lookup table that picks and sorts the records, in place of *View*:

* One `<fetch>` with one `<entity>` on the lookup table, without totals (`aggregate`). `<link-entity>` elements work.
* Its `top` and `count` are ignored. The Lookup list loads 25 records at a time as it scrolls, and the other modes
  stop at *Option limit*.
* FlexLookup doesn't add a condition on the status: add `<condition attribute="statecode" operator="eq" value="0" />`
  to offer active records only.
* The columns named in its `<attribute>`, `<order>` and `<condition>` elements, outside `<link-entity>`, must be
  logical names of columns of the lookup table. FlexLookup checks them as the field loads. Mistakes inside
  `<link-entity>` show as a setting error at the first query.
* Condition values can hold tokens, which the filter values below fill.

With a view or a query, the records come in the order of its `<order>` elements, or by name when it has none, and then
by record ID, unless it sorts on a linked table.

*Filter by field* and *Filter column* offer only the records that belong to the record in another lookup on the form:

* *Filter by field*: bind it to a lookup column of the form's table, for example the record's region.
* *Filter column*: the logical name of a lookup, customer or owner column of the lookup table that points to the table
  of *Filter by field*.
* Set both, or neither.

While *Filter by field* holds a record, the list offers the records whose *Filter column* holds that record, and an
open list runs again when it changes. **New** fills the new record's *Filter column* with it.

*When the filter changes* applies when the user, a rule or a script changes *Filter by field* while the record is
open. The filter values and *Extra filter* never remove selections.

* *Keep selections* (default): the selected records stay.
* *Remove selections that don't match*: FlexLookup reads the *Filter column* of the selected records (one request) and
  removes those that don't hold the new record. When *Filter by field* is cleared, it removes every record with *When
  the filter is empty* = *Show no records*, and none with *Show all records*. If the read fails, the field says "The
  selected records couldn't be checked against this field's filter. Check them before you save." and tries again
  when the pointer or the focus enters the field. A read-only field waits until it's editable.

*When the filter is empty* covers an empty *Filter by field* and the empty tokens of *FetchXML*:

* *Show all records* (default): an empty *Filter by field* adds no condition. A condition whose token is empty counts
  as met: it's left out of the query, and so is an `or` filter that holds it.
* *Show no records*: until they have a value, the field offers no records and shows "Select &lt;column&gt; first.",
  with the name of the empty column, or "Save the record first." for `{recordid}` on a new record. **New**, the recent
  records and Advanced lookup are hidden meanwhile.

*Filter value 1* to *Filter value 3* bring values from the form into *FetchXML*. Bind each to a column of the form's
table: a lookup, choice, choices, yes/no, text, number or date column. Its value replaces `{value1}`, `{value2}` or
`{value3}` in the query, as the table below shows. Two more tokens need no setting: `{currentuser}`, the ID of the
user, and `{recordid}`, the ID of the record the form shows (empty until a new record is saved).

| Column | What replaces the token |
| --- | --- |
| Lookup | The ID of its record |
| Choice | The number of the choice |
| Choices | One `<value>` element per selected choice. Use the token alone in a `value` attribute or a `<value>` element, for example with `operator="in"` |
| Yes/no | `1` or `0` |
| Number | The number, with a dot before the decimals |
| Text | The text. In `like`, `begins-with` and `ends-with` conditions and their `not-` forms, its `%`, `_` and `[` match only themselves |
| Date only | The date, as `yyyy-mm-dd` |
| Date and time | With `on`, `on-or-before`, `on-or-after` and `not-on`: the date in the user's time zone, as `yyyy-mm-dd`. With other operators: the time in UTC, as `yyyy-mm-ddThh:mm:ssZ`. A time zone independent column gives its date and time as entered, without the `Z` |

* Tokens work in the `value` attribute of a condition and in its `<value>` elements, also inside `<link-entity>`.
  Their names aren't case-sensitive.
* Any other `{name}` in the query, or a filter value token whose setting isn't bound, is a setting error.
* An empty value follows *When the filter is empty*.

*Extra filter* is for form scripts. Bind it to a text column of the form's table, and have a script fill that column
with a FetchXML `<filter>` on the lookup table. FlexLookup adds it to the view or *FetchXML*:

* One `<filter>`, which can hold more `<filter>` elements, with `<condition>` elements on the lookup table's own
  columns (without `entityname` or `valueof`) and `<value>` elements inside the conditions.
* An empty column, or a filter without conditions, adds nothing.
* Anything else, or a filter that Dataverse rejects, is a setting error until the script changes the value.
* In the script, call `setSubmitMode("never")` on the column, so that the filter isn't saved with the record.
* A new value applies at once, and an open list runs again. See the [example](#examples).

When *FetchXML*, *Filter by field* or *Extra filter* narrows the field, a record created with **New** or picked in
Advanced lookup is checked against the field's query before it's added; one that doesn't match is left out with
"Records that don't match this field's filter weren't added." Records already in the field stay when they no longer
match, unless *When the filter changes* removes them. [5.7 Filters](docs/developer-guide.md#57-filters) in the
developer guide shows how FlexLookup builds the query.

### Dropdown, Radio buttons and Buttons

*Option limit* is the most records these modes list, from 1 to 200; other numbers move into that range, and blank
uses 100. They list the records in the order of the view or *FetchXML*, and a selected record that isn't among them
comes first, so that it can always be seen and cleared. The Dropdown loads its records when its list first opens;
Radio buttons and Buttons load them as the form opens.

**More...** at the end of the list reaches the records past the limit. When the query returns records more than once,
for example through a `<link-entity>`, the list can stop after 10 pages short of *Option limit*; **More...** then
loads more of it first. Once the list is full, *Advanced lookup* sets what **More...** does:

* *Show* (default): it opens the platform's Advanced lookup, but not while *Filter by field* (with a value),
  *FetchXML* or *Extra filter* narrows the list.
* *Hide*: no Advanced lookup, and no **More...** once the list is full.
* *Show, also when filtered*: it opens Advanced lookup on filtered fields too, with the same filter applied there. Not
  when *FetchXML* has a `<link-entity>`, or a condition with `entityname` or `valueof`, which Advanced lookup can't
  apply.

Advanced lookup opens on the field's view: *View*, or else the field's view on the form, or else the table's default
lookup view. With *FetchXML*, it opens on the field's view on the form, or else the table's default lookup view, with
the query's filters added, so it can't show records that view leaves out, such as inactive ones. It lets the user pick
several records while two or more still fit, and one otherwise. Picks that don't fit are left out with a note such as
"2 of 3 added.", and on a filtered field, picks that don't match the filter with "Records that don't match this
field's filter weren't added." **More...** doesn't open it while a field that can hold several records is full, or
while the field is read-only or offline. Lookup mode has no Advanced lookup.

### Selections summary

*Selections summary* keeps a text copy of the selection, for views, exports and flows. Bind it to a single line of
text column (format Text or Text area) or a multiple lines of text column of the form's table. FlexLookup fills it with
the chip text of the selected records, separated by semicolons: "Contoso - Pat Morgan; Fabrikam - Sam Rivera".

* It's written whenever someone changes the selection in this field, and from then on whenever the lookup columns
  change while the record is open, for example from a rule or a script. It's also written again when a chip's record
  is changed in a dialog (*Chip click* = *Open in a dialog*) after the summary was written. The form saves it with the
  record.
* It isn't written when a record opens, or when the lookup columns change outside the form (imports, flows, other
  forms). Fill the existing records once, for example with a flow.
* It follows the [chip text settings](#selected-records), but leaves out the chip text columns that have column
  security, so that it can't show a secured value. Without chip text columns, it holds the names.
* It's emptied with the selection, and cut to the column's maximum length with "…".
* Anyone who can read the column can read the text. People who can't update it can't change the selection: the
  field says "You don't have permission to change &lt;column&gt;."

### Examples

**FetchXML with tokens.** On the Client form, a *Partner clients* field holds up to five other clients, in the lookup
columns `contoso_partner1` to `contoso_partner5`. It offers the active clients of the client's region that the user
manages, and never the client itself.

1. Bind *Lookup 1* to *Lookup 5* to `contoso_partner1` to `contoso_partner5`.
2. Bind *Filter value 1* to the form's *Region* column, `contoso_regionid`.
3. Set *FetchXML* to:

   ```xml
   <fetch>
     <entity name="contoso_client">
       <attribute name="contoso_name" />
       <attribute name="contoso_individual" />
       <filter type="and">
         <condition attribute="statecode" operator="eq" value="0" />
         <condition attribute="contoso_regionid" operator="eq" value="{value1}" />
         <condition attribute="contoso_managerid" operator="eq" value="{currentuser}" />
         <condition attribute="contoso_clientid" operator="ne" value="{recordid}" />
       </filter>
       <order attribute="contoso_name" />
     </entity>
   </fetch>
   ```

`{value1}` becomes the ID of the region on the form, `{currentuser}` the ID of the user (`contoso_managerid` is a
lookup to users), and `{recordid}` the ID of the client. With *Row details* blank, the list shows the Individual under
each name. With *When the filter is empty* = *Show all records*, a client without a region is offered the clients of
every region, and a new client, which has no ID yet, the query without its last condition. With *Show no records*,
the list says "Select Region first." or "Save the record first." instead.

To filter on several choices, bind *Filter value 2* to a choices column of the form and add
`<condition attribute="contoso_sector" operator="in" value="{value2}" />`, where `contoso_sector` is a choice column of
the Clients table with the same values. Each selected choice becomes a `<value>` element.

**Filter by field.** On a Project form, a *Clients* field holds the project's clients in `contoso_client1` to
`contoso_client4`. Projects and clients both have a *Region* lookup, `contoso_regionid`. To offer only the clients of
the project's region:

| Setting | Value |
| --- | --- |
| *Filter by field* | The project's *Region* column |
| *Filter column* | `contoso_regionid` |
| *When the filter changes* | *Remove selections that don't match* |
| *When the filter is empty* | *Show no records* |

Until the project has a region, the list says "Select Region first." and offers no **New** and no recent records. Once
it has one, the list, the recent records and **New** follow it: a client created with **New** gets the project's
region. When the user picks another region, the clients of other regions leave the field; when the user clears the
region, the field is emptied.

**Extra filter from a form script.** The same Project form offers only gold clients (`contoso_tier` = 1) to priority
projects (`contoso_priority` = 1):

1. Add a multiple lines of text column, `contoso_clientfilter`, to the Project table. Bind *Extra filter* to it, and
   put its field in a hidden section of the form.
2. Add this function to a JavaScript web resource of the form, and register it on the form's OnLoad event and on the
   OnChange event of *Priority*, with **Pass execution context as first parameter** ticked:

   ```js
   function contosoClientFilter(executionContext) {
       const form = executionContext.getFormContext();
       const filter = form.getAttribute("contoso_clientfilter");
       const priority = form.getAttribute("contoso_priority").getValue();
       filter.setSubmitMode("never");
       filter.setValue(priority === 1
           ? '<filter><condition attribute="contoso_tier" operator="eq" value="1" /></filter>'
           : null);
   }
   ```

`setSubmitMode("never")` keeps the filter out of the record's save. FlexLookup applies each new value at once, and
clearing the column removes the filter. When you build the filter from text the user typed, escape `&`, `<` and `"`
in it, or the filter isn't valid XML.

## Keyboard and accessibility

Every display mode works with the keyboard alone. The control follows the user's right-to-left setting, where ← and
→ swap. Enter, Space, Delete and Backspace act once when held down. In Lookup mode, while an input method composes
text (Japanese, Chinese or Korean, for example), its keys are left to it.

Below, *one record* means a field that can hold a single record: it has one lookup column, or its limit is 1
(*Maximum selections*, *Hidden lookup columns*). *Several records* means any other field.

**Lookup mode**

| Where | Keys | What happens |
| --- | --- | --- |
| Search box | Typing | Searches once *Search from* characters are typed and *Search delay (ms)* has passed |
| Search box | Enter | While the list shows search results or every record, picks the first record; with *Checkboxes* On, ticks it but never unticks it. Otherwise, with nothing typed, lists all records |
| Search box or magnifier | ↓ | Moves to the first row, when the list shows records |
| Magnifier | Enter or Space | Searches the typed text, even when it's shorter than *Search from*, or lists all records |
| Row | ↓ or ↑ | Next or previous row. ↑ on the first row goes back to the search box; ↓ on the last row loads the next page |
| Row | → or ← | → shows the row's other details and ← hides them, when it has more than one |
| Row | Enter or Space | Picks the record and closes the list. With *Checkboxes* On, ticks or unticks it, and the list stays open |
| Row | A character | Goes back to the search box, which takes the character after the text already there |
| **All records**, **Recent records**, **New**, **More...** | Enter or Space | Switches the list, opens the new record form, or loads more records |
| Field or list, while the list is open | Escape | Closes the list, and only the list: a form or dialog around the field stays open |
| Field or list, while the list is open | Tab or Shift+Tab | Moves through the stops of the field (the first chip, **+N**, the search box, the magnifier) and of the list (the switch, the current row, **New**, **More...**) and wraps around, so the list stays open. Press Escape first to leave the field |
| Chip | ← or → | Previous or next chip |
| Chip | Enter | Opens the record as *Chip click* says. Ctrl+Enter or Shift+Enter opens it in a new window |
| Chip | Delete or Backspace | Removes the record and moves the focus to the search box |
| **+N** | Enter or Space | Shows every chip, or collapses them again |

Typed text stays in the search box when the list closes. Enter, ↓ and a click don't search it again; typing does, and
a press outside the field clears it.

**Dropdown**

| List | Keys | What happens |
| --- | --- | --- |
| Closed | ↓, ↑, Enter or Space | Opens the list |
| Closed | A letter | Opens the list and highlights the next option that starts with it |
| Open | ↓, ↑, Home, End, Page Down, Page Up | Moves the highlight. Page Down and Page Up move it by 10 options |
| Open | Letters | Highlights the next option that starts with the letters typed. Letters typed within half a second add up |
| Open | Enter or Space | One record: picks the highlighted option and closes the list; the first option, ---, empties the field. Several records: ticks or unticks it, and the list stays open. On **More...**: loads more options or opens Advanced lookup |
| Open | Alt+↑ | One record: picks the highlighted option and closes the list. Several records: closes the list |
| Open | Tab or Shift+Tab | One record: picks the highlighted option, closes the list and moves on. Several records: closes the list and moves on |
| Open | Escape | Closes the list without a change |

While the field holds a record, its clear button (×) follows it in the tab order.

**Radio buttons and Buttons**

* *Radio buttons*, one record: radio buttons, with **None** to empty the field. The browser's own keys apply: Tab moves
  into the group at the selected option, and the arrow keys select the next or the previous one. Several records: check
  boxes, each a tab stop; Space ticks or unticks one.
* *Buttons*, one record: the buttons act as one set of radio buttons with a single tab stop. ↓ and → select the next
  button, ↑ and ← the previous one (both wrap around), Home and End the first and the last. Delete or Backspace
  empties the field. Enter or Space on the selected button keeps it; a mouse click on it empties the field. Several
  records: toggle buttons, each a tab stop; Enter or Space toggles one.
* **More...** is a button in both modes: Enter or Space.
* In a read-only field, the arrow keys don't change the selection.

**On forms.** The platform's keyboard library (Tabster) handles Tab before other code on the form page and can move
the focus out of an open list. While a list is open, FlexLookup marks the field, and in Lookup mode the list too, with
`data-tabster='{"focusable":{"ignoreKeydown":{"Tab":true}}}'`, so Tab stays with the control. The field's mark comes
off when the list closes.

**Screen readers**

* **Lookup mode.** The search box is a combobox named "&lt;label&gt;, Lookup" in a field that can hold one record and
  "&lt;label&gt;, Multiple Selection Lookup" in the others, where the label is the field's label on the form; it's
  marked required when a lookup column is required. The magnifier is a button named "Search records for
  &lt;label&gt;, Lookup field". Each chip is a link named by its text, with ", Required" on the records up to the last
  required lookup column and ", Readonly" in a read-only field; a chip that doesn't open (*Chip click* = *Nothing*) is
  marked unavailable. A chip's remove button is "Delete &lt;text&gt;", and **+N** is "Expand selected records
  +&lt;n&gt;", then "Collapse selected records".
* **The list** of Lookup mode is a tree named "Lookup results", or "Lookup recently used results" for recent records.
  Each row is named by the record's name and its details. With *Checkboxes* On, the tree allows several selected rows
  and each row says whether it's selected; once the field is full, the rows it can't take are unavailable. A row with
  more details has a "More details for record: &lt;name&gt;" button and the hint "Press the left or right arrow keys
  to toggle additional details".
* **Announcements** in Lookup mode: "&lt;text&gt; added" after a pick, "Removed &lt;text&gt; record" after a removal,
  and while the list is open, its state: "Loading...", "&lt;n&gt; items found.", "&lt;n&gt; items found. More items may
  load when bottom of list is reached." and the list's [messages](#messages).
* **The other modes.** The Dropdown is a combobox named by the field's label, with a listbox that allows several
  selected options in a field of several records; its clear button is "Clear selection". Radio buttons form a radio
  group named by the label, or a group of check boxes. Buttons form a radio group of buttons, where the selected one
  announces Delete as its shortcut, or a group of toggle buttons that are pressed or not. Each says when it's required.
  The open Dropdown announces "Loading...", "Records couldn't be loaded.", "No records found." and the filter's
  messages, such as "Select &lt;column&gt; first."; in Radio buttons and Buttons, these texts describe the group.
* **In every mode**, a tick refused because the field is full announces how many records are selected, for example
  "4 of 4 selected". A note under the field is an alert: it's read when it appears, and it describes the field while
  it shows.

**High contrast.** In Windows high contrast themes (forced colours), outlines frame the field, the chips and the lists
without moving anything. The focus, the Lookup list's ticked check boxes, the selected radio button and selected buttons
use the system's highlight colours; the check boxes of the Dropdown and Radio buttons show their tick in the system's
text colour, like the platform's own check boxes; and unavailable options its grey text. With the system's reduced
motion on, nothing animates.

How this is built: [6.2 Keyboard](docs/developer-guide.md#62-keyboard),
[6.3 Focus and the form's keyboard library](docs/developer-guide.md#63-focus-and-the-forms-keyboard-library) and
[6.5 Accessibility](docs/developer-guide.md#65-accessibility).

## Messages

FlexLookup shows its messages in the user's language, English or French, in three places:

* **In the list**, about what the list holds: "Loading...", "No records found." and the like. Radio buttons and Buttons
  show these under the field, and the Dropdown in its open list.
* **Under the field, in red**, about a change that couldn't be made in full, or about the field itself. In Lookup mode,
  a note about a change has a **Dismiss** button. Most notes about a change also go with the next change. A problem with
  the field itself makes it read-only until it's solved.
* **For people who can change forms** (the Write privilege on the System Form table), a setting problem also names
  the setting and the reason (second table below).

![The list says that the records couldn't be loaded](docs/images/lookup-error.png)

| Message | When it shows | What to do |
| --- | --- | --- |
| Type to search or press Enter to browse | Lookup mode: the empty search box is clicked while *Open list on click* is Off and there are no recent records to show, or fewer characters than *Search from* are typed | Type, or press Enter to list all records |
| Loading... | The records are on their way | Wait |
| No records found. | Nothing matches the typed text, or the view, *FetchXML* and the filters leave nothing to offer | Type something else, or check the view and the filters |
| No records found. Create a new record. | The same, in Lookup mode, when **New** is offered | Select **New** to create the record |
| Too many records match. Type more characters to narrow the search. | Lookup mode: the search reached the environment's quick find limit, or ten pages in a row brought only records already listed or selected | Type more characters |
| Records couldn't be loaded. Try again. | Lookup mode: a search failed. Also under the field, when the records picked in Advanced lookup couldn't be checked against the field's filter | Search again. If it keeps failing, see [Troubleshooting](#troubleshooting) |
| Couldn't load more records. Select More... to try again. | Lookup mode: the next page failed to load | Select **More...** |
| Records couldn't be loaded. | Dropdown, Radio buttons and Buttons: the options failed to load, or **More...** failed | Select **Try again**, next to the message |
| Select &lt;column&gt; first. | *When the filter is empty* is *Show no records*, and *Filter by field*, or a filter value that *FetchXML* uses, is empty | Fill &lt;column&gt; first |
| Save the record first. | The same, when *FetchXML* uses `{recordid}` and the record isn't saved yet | Save the record |
| &lt;n&gt; of &lt;m&gt; added. | Advanced lookup returned more records than the field had room for: the first ones that fit were added | Remove records, then add the others |
| Records that don't match this field's filter weren't added. | A record from **New** or Advanced lookup doesn't match the field's filter | Pick a record that matches, or change the filter first |
| The new record was saved, but it couldn't be checked against this field's filter, so it wasn't added. Search for it to add it. | The check of a record made with **New** failed | Search for the record and pick it |
| The selected records couldn't be checked against this field's filter. Check them before you save. | *When the filter changes* is *Remove selections that don't match*, *Filter by field* changed, and the check couldn't be made | Check the records before you save. FlexLookup checks again when the pointer or the focus enters the field, and the note goes once a check works |
| You don't have permission to change &lt;column&gt;. | The change needs a lookup column, or the *Selections summary* column, that column security doesn't let the user update | Ask an administrator for update access to the column |
| &lt;column&gt; can't be changed on this form. | The change needs one of the *Lookup 2* to *Lookup 20* columns, and its field is locked on the form | Unlock the field on the form ([Troubleshooting](#troubleshooting)) |
| The change wasn't saved to the form. Check the selected records and try again. | The form didn't take a change within 5 seconds, or a script or business rule put other records into the lookup columns meanwhile. The field shows what the form holds | Check the records and change them again |
| The record couldn't be opened. | A chip's record couldn't be opened | Try again |
| The new record form couldn't be opened. | **New** couldn't open its form | Try again, or set *New* to another form |
| Advanced lookup couldn't be opened. | **More...** couldn't open Advanced lookup | Try again |
| (No name) | A record's name is empty. This text stands in for the name on its chip, its row or option, and in the *Selections summary* | Give the record a name |
| A saved value doesn't belong to this table. Contact your administrator. | A lookup column holds something other than one record of the lookup table. The field is read-only | An administrator corrects the record's lookup columns |
| This field can't be changed for several records at once. Open each record to change it. | The field is in the dialog that edits several records at once, where it's read-only | Change each record on its own form |
| Bind Lookup 1 to Lookup 20 in order, to different lookup columns of the same table. | The lookup columns are bound in a way that can't work. The field is read-only | Correct the binding (table below) |
| A FlexLookup setting is not valid. Check the view, FetchXML, column and filter settings. | A setting can't work, or Dataverse refused the field's query. The field is read-only | Correct the setting (table below) |

**Setting problems.** People who can change forms see these last two messages followed by the setting's name, as the
form designer shows it, and the reason, for example: "A FlexLookup setting is not valid. Check the view, FetchXML,
column and filter settings. Search columns: createdon isn't a text column (Single line of text)." Other users see only
the message, so open the form as someone who can change forms to find the cause.

| Setting | Reason | What to do |
| --- | --- | --- |
| *Lookup 1* | no column is bound. | Bind *Lookup 1* to a lookup column |
| *Lookup N* | no column is bound, but Lookup &lt;m&gt; has one. Bind Lookup 1 to Lookup 20 in order, without skipping any. | Bind the Lookups in order from *Lookup 1*, without gaps |
| *Lookup N* | the column &lt;column&gt; is already bound to Lookup &lt;m&gt;. Bind each Lookup to a different column. | Bind each Lookup to a column of its own |
| *Lookup N* | the column &lt;column&gt; can point to more than one table, like a customer or regarding column. Bind a lookup to one table. | Bind lookup columns that point to one table |
| *Lookup 1* | the table this column points to couldn't be read. | Check the column of *Lookup 1* |
| *Lookup N* | the column &lt;column&gt; points to &lt;table&gt;, but Lookup 1 points to &lt;table&gt;. All these columns must point to the same table. | Bind columns that point to the table of *Lookup 1* |
| *Lookup 1* | the table &lt;table&gt; has no primary name column, so it can't be used. | Use a table that has a primary name column |
| *Chip text columns*, *Row details*, *Search columns* | too many columns (&lt;n&gt;). List &lt;m&gt; at most. | List at most 5 columns, or 10 in *Search columns* |
| *Chip text columns*, *Row details*, *Search columns*, *Filter column*, *FetchXML* | "&lt;text&gt;" isn't a logical column name. | Enter logical names (letters, digits and underscores), separated by commas or semicolons |
| *Chip text columns*, *Row details*, *Search columns*, *Filter column*, *FetchXML* | &lt;column&gt; isn't a column of &lt;table&gt;. | Check the logical name |
| *Search columns* | &lt;column&gt; isn't a text column (Single line of text). | List single line of text columns only |
| *Filter column* | &lt;column&gt; isn't a lookup to the table of Filter by field. | Enter a lookup column of the lookup table that points to the table of *Filter by field* |
| *Filter by field* or *Filter column* | set Filter by field and Filter column together, or neither. | Set both, or clear both |
| *View* | "&lt;text&gt;" isn't a view ID (a GUID). | Enter the view's ID |
| *View* | no view has the ID &lt;id&gt;. | Check the ID |
| *View* | the view is for &lt;table&gt;, not &lt;table&gt;. | Use a view of the lookup table |
| *View* | the view is inactive. Activate it or use another view. | Activate the view, or use another one |
| *View* | the view's query or layout can't be read. | Use another view |
| *View* | blank, and &lt;table&gt; has no active default lookup view. Enter a view ID. | Enter a view ID |
| *FetchXML* | View is also set. Use View or FetchXML, not both. | Clear one of them |
| *FetchXML* | the query isn't valid XML. | Correct the XML |
| *FetchXML* | the query must be one `<fetch>` with one `<entity>` on &lt;table&gt;, without totals. | Query the lookup table, without `aggregate` |
| *FetchXML* | &lt;token&gt; isn't a token FlexLookup knows. Use `{value1}` to `{value3}`, `{currentuser}` or `{recordid}`. | Use one of these tokens |
| *Filter value N* | `{valueN}` is used, but Filter value N isn't bound to a column. | Bind *Filter value N* to a column of the form |
| *Filter value N* | `{valueN}` holds several choices. Use it on its own in a value attribute or a `<value>` element. | Put the token alone in a `value` attribute or a `<value>` element |
| *Extra filter* | use one FetchXML `<filter>` with conditions on the lookup table's own columns. | Correct the form script that fills the column |
| *View*, *FetchXML* or *Extra filter* | Dataverse rejected the query: &lt;reason&gt; | Correct that query. The reason is the start of Dataverse's own message |

## Upgrade

The FlexLookup package holds only the control, so importing a newer one changes no form, table or column. To upgrade:

1. Get the newer package of the same kind as the installed one: managed over managed, unmanaged over unmanaged
   ([Download](#download), [Managed or unmanaged](#managed-or-unmanaged)).
2. Import it over the installed solution, as in [Import the solution](#import-the-solution).
3. After an unmanaged import, select **Publish all customizations**. Only that updates the control's registration, its
   list of settings; publishing a form doesn't.
4. Wait about 5 minutes, then reload the app. For a few minutes after a publish, the app keeps the previous form and
   control definitions, so a page loaded right away can still run the old version.

**The same-version rule.** Importing a package with the same version as the installed one doesn't replace the
control's files: the old ones stay. Each package you import must have a higher version. The solution's version follows
the control's: control 1.0.25 is solution 1.0.25.0. To import a build of your own, raise the version first:

```
npm version 1.0.25 --no-git-tag-version
python scripts/manifest.py
node scripts/build.mjs
```

`npm version` sets the version in `package.json`, `scripts/manifest.py` writes it into the manifest and the solution,
and `scripts/build.mjs` refuses to build while they differ ([Build](#build)). The developer guide has more in
[2.6 The same-version rule](docs/developer-guide.md#26-the-same-version-rule) and
[11. Releasing a new version](docs/developer-guide.md#11-releasing-a-new-version).

## Uninstall

1. **Remove the control from every form that uses it**, main and quick create forms: Dataverse refuses to delete the
   control while a form still uses it. In the form designer, select the field of *Lookup 1*, open the menu (⋮) of
   *FlexLookup* under **Components** and select **Delete**: the component's menu, not **Delete** on the command bar,
   which removes the field from the form. Save and publish the form. The field is then a standard lookup again, and the
   fields of *Lookup 2* to *Lookup 20* stay in their hidden section.
2. **Delete the solution.**
   * Managed: in **Solutions**, select *FlexLookup* and **Delete**. This removes the control.
   * Unmanaged: deleting the solution removes only the solution, not the control. First open the solution, select the
     custom control `kv_KV.FlexLookup` and select **Remove** → **Delete from this environment**. Then delete the
     solution and select **Publish all customizations**.

Uninstalling doesn't touch data. The selections stay in the lookup columns, which belong to your table, not to the
solution, and so does the text in a *Selections summary* column. The publisher `KV` stays too; delete it once no
solution uses it.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| A setting is missing from the form designer, or shows an old name or description, after an import | The control's registration, its list of settings, changes only with **Publish all customizations**; publishing a form doesn't change it | Select **Publish all customizations** |
| The new version doesn't show after an import | The package had the same version as the installed one, so its files didn't replace the installed ones | Raise the version, build and import again ([Upgrade](#upgrade)) |
| A change doesn't show right after a publish | The app keeps the previous form and control definitions for a few minutes | Reload after about 5 minutes |
| The field is read-only with "Bind Lookup 1 to Lookup 20 in order, ..." or "A FlexLookup setting is not valid. ..." | The binding or a setting can't work | Open the form as someone who can change forms to see the setting and the reason, then correct it ([Messages](#messages)) |
| "Records couldn't be loaded. Try again." at every search | The connection is down, or *FetchXML* or *Extra filter* has a `like` condition on a lookup, choice, number or date column: Dataverse refuses those, even inside a quick find filter | For lookup, customer, owner, choice, status and status reason columns, put the `like` condition on the column's name attribute (`<column>name`). Use another operator for numbers and dates |
| A record is missing from the list | The view or *FetchXML* leaves it out (inactive records, for example); *Filter by field*, a filter value or *Extra filter* leaves it out; the typed text isn't in the search columns, or isn't at the start of one while *Match* is *Begins with*; or the record is already in a field of several records while *Checkboxes* is Off | Check the query and the filters, *Search columns* and *Match* ([Searching](#searching)) |
| The field takes fewer records than it has lookup columns | *Maximum selections* is lower, or *Hidden lookup columns* is *Stop at the first hidden one* and the field of one of *Lookup 2* to *Lookup 20* is hidden on the form, by a business rule for example | Raise *Maximum selections*, show the field, or choose *Fill them*. Hide the section that holds the fields, not the fields ([Selected records](#selected-records)) |
| The field keeps the old limit after the column bound to *Maximum selections* is cleared | *Maximum selections* never receives a cleared value from its column: the form keeps passing the old one until the record is reloaded | Reload the record. To lift the limit at once, set the column to the number of lookup columns instead of clearing it |
| **New** is missing from the list | The user can't create records of the table; *New* is *Hide* or *Hide, and no strip at the bottom of the list*; or the field is full, read-only or waiting for its filter | Give the user the create privilege ([Security roles](#security-roles)), change *New*, or make room |
| A record made with **New** isn't added to the field | It doesn't match the field's filter, or its check failed (a note says which); *New* is *New window*, which never adds the record; or the new record's form was closed without saving | Search for the record and pick it |
| **More...** is missing in Dropdown, Radio buttons or Buttons | Every record fits in *Option limit*; *Advanced lookup* is *Hide* and the list is complete; *Advanced lookup* is *Show* and *Filter by field*, *FetchXML* or *Extra filter* narrows the list; *FetchXML* uses `link-entity`, or a condition with `entityname` or `valueof`; or the field is full, read-only or offline | Raise *Option limit*, or choose *Show, also when filtered* ([Dropdown, Radio buttons and Buttons](#dropdown-radio-buttons-and-buttons)) |
| Advanced lookup doesn't show records that the list shows | With *FetchXML*, Advanced lookup opens on the field's view on the form, or else the table's default lookup view, with the query's filters added, so it can't show records that view leaves out, such as inactive ones | Set the field's view on the form to a view that has them, use *View* in place of *FetchXML*, or raise *Option limit* so that the list holds them |
| Recent records don't show | *Recent records* is *Hide*; the field is read-only, waiting for its filter or offline, or full while *Checkboxes* is Off; it can hold one record and already holds it; or none of the user's recent records of the table pass the field's query and filters | Set *Recent records* to *Show*, or open the records once |
| A chip shows "********" and the field is read-only | Column security: the user can't read one of the lookup columns | Give the user read access to the column, if they need it |
| "&lt;column&gt; can't be changed on this form." | The field of one of *Lookup 2* to *Lookup 20* is locked (read-only) on the form | Unlock the field, and keep it in a hidden section instead |
| "The change wasn't saved to the form. ..." | A form script or business rule changed the lookup columns while FlexLookup's change was on its way, or the form didn't take the change | Look for scripts and rules that set the lookup columns |
| The *Selections summary* column is empty on older records | It's written when someone changes the selection in this field, and then while the record stays open; never when a record opens, or for changes made elsewhere | Fill it once on existing records |
| The app fails with "Could not find a property named ..." after a column was deleted | The app's metadata still lists the deleted column | Publish the table and wait about 5 minutes |

## Limitations

* **Where it runs.** Forms of model-driven apps: main forms and quick create forms. In the dialog that edits several
  records at once, the field is read-only.
* **One table, 20 records.** All the lookup columns of a field point to the same table, which needs a primary name
  column. Customer, regarding and other columns that can point to several tables can't be bound. A field holds one
  record per lookup column, 20 at most.
* **Rules hold in the control only.** *Maximum selections*, *Hidden lookup columns*, the view, *FetchXML* and the
  filters decide what this field offers and takes. Form scripts, business rules, imports, flows and the Web API can
  still put any record of the table into the lookup columns. Records already above a lowered limit stay.
* **A cleared *Maximum selections* column** isn't passed to the control: the old limit stays until the record is
  reloaded.
* **Hidden lookup columns** looks at each field's own visibility, not at its section's, on the record's main form and in
  quick create forms. It checks when the form updates the field, when the pointer or the focus enters it, and before
  each pick.
* **Searching** is in Lookup mode only. The other modes list the first *Option limit* records (1 to 200) in the query's
  order, and the Dropdown jumps to options by their first letters. *Search columns* takes up to 10 single line of text
  columns. With the Quick Find view's columns, lookup, customer, owner, choice, status and status reason columns are
  searched through their name attribute, and number, date and other columns are left out. *All words* uses the first
  five different words typed, and *Contains* is slower on large tables.
* **Queries.** *FetchXML* must be one `<fetch>` with one `<entity>` on the lookup table, without totals; its `top` and
  `count` are ignored. *Extra filter* takes one `<filter>` with conditions on the table's own columns. Dataverse refuses
  a `like` condition on a lookup, choice, number or date column, even inside a quick find filter.
* **Advanced lookup** opens from **More...** in Dropdown, Radio buttons and Buttons, never in Lookup mode, and not
  offline. The platform's dialog can't limit how many records are ticked: with one place left, it opens for a single
  pick; otherwise FlexLookup adds the first records that fit and says how many. With *FetchXML*, it's offered only
  with *Show, also when filtered* and a query without `link-entity` or conditions with `entityname` or `valueof`, and it
  opens on the field's view on the form, or
  else the table's default lookup view, with the query's filters added, so it can't show records that view leaves out.
* **Recent records** are in Lookup mode only: up to 10 of the records the user opened recently in the app, read at most
  once a minute, and not offline.
* **New.** Only the quick create form receives the typed text, as the new record's name (up to 100 characters). A
  record made with *New* = *New window* isn't added to the field.
* **Filters and kept selections.** Only a change of *Filter by field* can remove selections, with *When the filter
  changes* = *Remove selections that don't match*. Changes of the filter values or of *Extra filter* never remove any,
  so a field can hold records that its list no longer offers.
* **Selections summary** is written only from this field: when someone changes the selection, and then while the record
  stays open. It leaves out secured chip text columns and is cut to the column's maximum length.
* **The list** opens below or above the field at any window size, shortened to the space there; it never opens full
  screen.
* **Languages.** The setting names and descriptions come in English and French. At run time, users whose language is
  French (language IDs 1036, 3084, 4108, 2060 and 5132) see French, and everyone else English.
* **Offline**, the field offers no recent records and no Advanced lookup.
* **Updates.** Each package you import needs a higher version than the installed one ([Upgrade](#upgrade)).

## How it works

* **The lookup columns hold the selection.** Each selected record sits in one lookup column of the form's table, in
  order: the first in *Lookup 1*, the next in *Lookup 2*, and so on. A pick fills the next free column, and a removal
  moves the later records up, so the columns stay filled from *Lookup 1* on. When a record opens, FlexLookup shows the
  records of its columns in that order, leaving out empty columns and repeats, and writes nothing until someone changes
  the selection ([1.2 How a selection is stored](docs/developer-guide.md#12-how-a-selection-is-stored)).
* **Outputs.** FlexLookup saves nothing itself. After a change it hands the form the new values of the lookup columns
  that changed (an empty value for a column it clears) and, with *Selections summary*, the new summary text: the chip
  text of the selected records, separated by semicolons. The form sets those columns and saves them with the record,
  like any other change. FlexLookup then waits for the form to pass the values back. If they don't come within 5
  seconds, or other values come instead, the field shows what the form holds, with "The change wasn't saved to the form.
  ...". A form script that sets a bound column with `setValue` redraws the control at once.

**Requests.** FlexLookup reads from Dataverse and never writes to it. The table shows each request;
[Appendix B](docs/developer-guide.md#appendix-b-web-api-requests) of the developer guide lists them in full.

| What | When | Kept |
| --- | --- | --- |
| The table's details: primary columns, names, icon, whether quick create is on, and the types of the columns the settings name | When the field loads | For the page, shared by every FlexLookup field |
| The view: *View*, or the field's view on the form, or the table's default lookup view | When the field loads; with *FetchXML*, only for Advanced lookup with *Show, also when filtered* | For the page, shared |
| The Quick Find view's search columns | Lookup mode, with *Search columns* blank | For the page, shared |
| The environment's lookup settings: characters before a search, and the delay | Lookup mode, with *Search from* or *Search delay (ms)* left to the environment | For the page, shared |
| Records, with the view's or *FetchXML*'s query | Each search or page: 25 records in Lookup mode, *Option limit* + 1 in the other modes. Radio buttons and Buttons load at once, the Dropdown when its list first opens | Not kept |
| The chip text columns of the selected records | When a record shows whose chip text isn't known yet | 5 minutes, shared |
| The user's recent records of the table in the app (`GetRecentItems`), then those records through the field's query | Lookup mode, when the pointer or the focus enters the field | 1 minute; read again after **New**, or after a chip's record opened in a dialog closes |
| The *Filter column* of the selected records | After *Filter by field* changes, with *When the filter changes* = *Remove selections that don't match* | Not kept |
| A record from **New** or Advanced lookup, through the field's query | When the field is filtered | Not kept |
| Whether the user can change forms | When a setting problem shows | For the page, shared |

Failed requests aren't kept in the shared caches, so the next attempt asks again. When the table's details, the view or
the Quick Find view can't be read, FlexLookup tries again in the background up to five times, 2 to 32 seconds apart,
then at the next search or when the pointer or the focus enters the field. A setting that can't work isn't retried.

* **Queries.** Every mode keeps the view's or *FetchXML*'s columns, filters and order, and adds the condition of
  *Filter by field* and the *Extra filter*. A search in Lookup mode also adds a quick find filter with a `like`
  condition on each search column. A query without an order is sorted by name, and the record's ID comes last in every
  sort, unless the query sorts on a linked table. In the typed text, `*` is a wildcard, `%`, `_` and `[` match
  themselves, and characters that XML can't hold are dropped. Pages follow Dataverse's paging cookie.
* **The open list** opens in the page's top layer where the browser supports it. In Lookup mode, it opens below the
  field when the field's top is in the upper half of the window and above it otherwise, unless that side has too little
  room and the other has more. It's at least 350 pixels wide, never wider than the window, and lines up with the field's
  start edge, or with its far edge when it would cross the window's edge. The Dropdown's list is as wide as the field,
  and at least 160 pixels wide. Both follow the field while the form moves it, and close when the field scrolls out of
  view or is hidden, when the window loses the focus, or on a press outside.
* **Form tabs and leaving the form.** While the user switches form tabs, the form keeps the control in place, hidden.
  Leaving the form calls `destroy()` on each copy: FlexLookup closes its list, stops its timers and removes itself.
* **Look.** Colours come from the app's theme when the app passes one, and from built-in colours otherwise. Icons use
  the platform's icon font once it has loaded, and drawn copies until then; the table icon is the table's own icon
  when it has one. The control's files are stored in Dataverse as web resources under `cc_KV.FlexLookup/`.
* **Texts.** Record names and every other text go into the page as text, never as HTML.

## Repository layout

| Path | Contents |
| --- | --- |
| `FlexLookup/ControlManifest.Input.xml` | The control's definition: its settings, its files and the platform features it uses. Written by `scripts/manifest.py` |
| `FlexLookup/index.ts` | The controller: reads the settings and the lookup columns, picks the Lookup or choice view, answers the view's actions (search, pick, remove, open, **New**, Advanced lookup), checks the filters and writes the outputs |
| `FlexLookup/lookup.ts` | Lookup mode: the chips, **+N**, the search row, the list with its heading, rows, check boxes, **New** and **More...**, its placement, the keyboard and the announcements |
| `FlexLookup/choice.ts` | Dropdown, Radio buttons and Buttons: the options, **More...**, **Try again**, the keyboard and the announcements |
| `FlexLookup/data.ts` | Dataverse requests: table details, views, the Quick Find view, the environment's lookup settings, record queries, recent records, chip text, filter checks, and their caches |
| `FlexLookup/settings.ts` | Reads the settings and finds the ones that can't work |
| `FlexLookup/view.ts` | The interface between the controller and the views: the model it hands them and the actions they call |
| `FlexLookup/ui.ts` | Shared DOM helpers: elements, icons, the app's theme colours, the layer a list opens in, and following the field |
| `FlexLookup/strings.ts` | Every text shown at run time, in English and French |
| `FlexLookup/css/flexlookup.css` | The styles, including high contrast |
| `FlexLookup/strings/` | `FlexLookup.1033.resx` and `FlexLookup.1036.resx`: setting names and descriptions in English and French. Written by `scripts/manifest.py` |
| `FlexLookup.pcfproj` | The control's project, which the solution project builds |
| `solution/` | The Dataverse solution project, `solution.cdsproj`, with the solution's name, version and publisher in `src/Other/Solution.xml` |
| `scripts/manifest.py` | Writes the manifest, both resx files and the solution version from one table of settings; the version comes from `package.json` |
| `scripts/build.mjs` | Release build: the checks, `dotnet build`, and the two packages in `dist/` |
| `package.json`, `package-lock.json` | The version, the scripts and the exact development packages |
| `pcfconfig.json`, `tsconfig.json` | The build's output folder and target browsers; the TypeScript settings |
| `docs/` | The [developer guide](docs/developer-guide.md) and its Word copy, this README as a Word document, and the screenshots and the demo animation (`images/`) |
| `LICENSE` | The MIT License |
| `README.md` | This document |
| `.gitignore` | What Git leaves out: installed packages, build output (`out/`, `obj/`, `bin/`, `generated/`), `dist/`, and editor and system files |
| `dist/` | Built solution packages (not committed; attached to each release) |

## Build

Requirements: Node.js 22 or later; the .NET SDK, for the solution build (the released packages were built with .NET
SDK 7.0); Python 3.10 or later, only to regenerate the manifest. The first `dotnet build` gets the Power Apps build
packages from NuGet. Run the commands from the repository's root:

| Command | What it does |
| --- | --- |
| `npm ci` | Installs the exact development packages of `package-lock.json`: `pcf-scripts`, TypeScript and the PCF types |
| `npm run build` | Builds the control into `out/controls/FlexLookup`, as a development build. `npm run build:release` makes a production build there |
| `npm run typecheck` | Generates the manifest's types (`FlexLookup/generated/ManifestTypes.d.ts`) and type-checks the control in strict mode |
| `node scripts/build.mjs` | Builds the release packages |
| `python scripts/manifest.py` | After a change to a setting or to the version: writes `FlexLookup/ControlManifest.Input.xml`, both resx files and the solution version |

`scripts/build.mjs`:

1. Stops when `node_modules` is missing: run `npm ci` first.
2. Checks that the manifest and the solution carry the version of `package.json` (1.0.25 and 1.0.25.0). If not, it
   asks you to run `python scripts/manifest.py`.
3. Deletes `out`, `obj`, `solution/bin` and `solution/obj`, so nothing from an earlier build gets into the packages.
4. Runs `dotnet build -c Release` in `solution/`, which builds the control in production mode and packs the solution,
   unmanaged and managed.
5. Checks the result: the built manifest has every setting of `ControlManifest.Input.xml`, `bundle.js` is a production
   build (50 lines at most), and there are exactly two packages.
6. Copies them to `dist/FlexLookup_unmanaged.zip` and `dist/FlexLookup_managed.zip`.

To change the control, see the [developer guide](docs/developer-guide.md); to check a change before you release it,
[7. Testing your changes](docs/developer-guide.md#7-testing-your-changes); and for the build itself,
[8. Building and packaging](docs/developer-guide.md#8-building-and-packaging).

## License

Released under the [MIT License](LICENSE).
