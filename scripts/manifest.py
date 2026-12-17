"""Writes the control manifest, its resx files and the solution version from one table of settings."""
import json
import re
from pathlib import Path
from xml.sax.saxutils import escape, quoteattr

PROJECT = Path(__file__).resolve().parent.parent
ROOT = PROJECT / "FlexLookup"
VERSION = json.loads((PROJECT / "package.json").read_text(encoding="utf-8"))["version"]
if not re.fullmatch(r"\d+\.\d+\.\d+", VERSION):
    raise SystemExit(f"package.json version must be major.minor.patch, not {VERSION}")

SLOTS = 20

slots = [(f"lookup{i}", f"Lookup {i}", f"Lookup {i}",
          "Lookup column that holds the first selection. The control replaces this field." if i == 1 else
          f"Lookup column that holds selection {i}. It must point to the same table as Lookup 1. Keep it on the form in a hidden section, and don't lock it: while it's locked, changes that need it are blocked.",
          "Colonne de recherche qui contient la première sélection. Le contrôle remplace ce champ." if i == 1 else
          f"Colonne de recherche qui contient la sélection {i}. Elle doit pointer vers la même table que Lookup 1. Gardez-la sur le formulaire dans une section masquée, sans la verrouiller : tant qu’elle est verrouillée, les modifications qui en ont besoin sont bloquées.")
         for i in range(1, SLOTS + 1)]

# a type that starts with @ is a type group
groups = {
    "values": ["Lookup.Simple", "OptionSet", "MultiSelectOptionSet", "TwoOptions", "SingleLine.Text", "SingleLine.Email", "SingleLine.Phone",
               "SingleLine.URL", "SingleLine.Ticker", "SingleLine.TextArea", "Multiple", "Whole.None", "Decimal", "FP", "Currency",
               "DateAndTime.DateOnly", "DateAndTime.DateAndTime"],
    "text": ["SingleLine.Text", "SingleLine.TextArea", "Multiple"],
}
bound_settings = {"summary", "filterValue1", "filterValue2", "filterValue3", "extraFilter"}

value_settings = [(f"filterValue{i}", "@values", (f"Filter value {i}", f"Valeur de filtre {i}"),
                   (f"A column on this form whose value replaces {{value{i}}} in the FetchXML, to filter by a lookup, choice, yes/no, text, number or date. When it's empty, \"When the filter is empty\" applies.",
                    f"Une colonne de ce formulaire dont la valeur remplace {{value{i}}} dans le FetchXML, pour filtrer par une recherche, un choix, un oui/non, un texte, un nombre ou une date. Quand elle est vide, « Quand le filtre est vide » s’applique."),
                   None, None) for i in range(1, 4)]

# name, type, (english name, french name), (english description, french description), enum values [(name, en, fr)], default
settings = [
    ("displayMode", "Enum", ("Display mode", "Mode d’affichage"),
     ("How the field looks: a lookup, a dropdown like a choice field, radio buttons or buttons.",
      "Apparence du champ : une recherche, une liste déroulante comme un champ de choix, des boutons radio ou des boutons."),
     [("Lookup", "Lookup", "Recherche"), ("Dropdown", "Dropdown", "Liste déroulante"),
      ("Radio", "Radio buttons", "Boutons radio"), ("Buttons", "Buttons", "Boutons")], "0"),
    ("maxSelections", "Whole.None", ("Maximum selections", "Nombre maximal de sélections"),
     ("Most records the field can hold, from 1 to the number of Lookup columns. Bind it to a whole number column to set it per record, for example from a business rule. Blank uses every Lookup column. When the bound column is cleared while the record is open, the field keeps the last limit until the record is reloaded. Records already above the limit are kept.",
      "Nombre maximal d’enregistrements dans le champ, de 1 au nombre de colonnes Lookup. Liez-le à une colonne de nombre entier pour le définir par enregistrement, par exemple avec une règle métier. Vide : toutes les colonnes Lookup. Quand la colonne liée est vidée pendant que l’enregistrement est ouvert, le champ garde la dernière limite jusqu’à ce que l’enregistrement soit rechargé. Les enregistrements déjà au-delà de la limite sont conservés."), None, None),
    ("hiddenColumns", "Enum", ("Hidden lookup columns", "Colonnes de recherche masquées"),
     (f"Stop at the first hidden one: the field stops before the first Lookup 2 to {SLOTS} column whose field is on the form but hidden, for example by a business rule, so the limit follows the form. Put the Lookup 2 to {SLOTS} fields in a hidden section and leave the fields themselves visible. Applies on the record's main form and in quick create forms.",
      f"S’arrêter à la première masquée : le champ s’arrête avant la première colonne Lookup 2 à {SLOTS} dont le champ est sur le formulaire mais masqué, par exemple par une règle métier, et la limite suit le formulaire. Placez les champs Lookup 2 à {SLOTS} dans une section masquée et laissez les champs eux-mêmes visibles. S’applique au formulaire principal de l’enregistrement et aux formulaires de création rapide."),
     [("Fill", "Fill them", "Les remplir"), ("Skip", "Stop at the first hidden one", "S’arrêter à la première masquée")], "0"),
    ("chipColumns", "SingleLine.Text", ("Chip text columns", "Colonnes du texte des puces"),
     ("Up to 5 columns shown after the record name, separated by commas. Example: emailaddress1.",
      "Jusqu’à 5 colonnes affichées après le nom de l’enregistrement, séparées par des virgules. Exemple : emailaddress1."), None, None),
    ("chipFormat", "Enum", ("Chip text format", "Format du texte des puces"),
     ("How the chip text columns follow the name.",
      "Comment les colonnes du texte des puces suivent le nom."),
     [("Separator", "Separator: Name - Detail", "Séparateur : Nom - Détail"), ("Brackets", "Brackets: Name (Detail)", "Parenthèses : Nom (Détail)")], "0"),
    ("separator", "SingleLine.Text", ("Chip text separator", "Séparateur du texte des puces"),
     ("The text between the name and each chip text column, or between the columns inside brackets. Blank uses a dash, or a comma inside brackets. A comma or a semicolon gets a space after it, and any other text a space on each side.",
      "Le texte entre le nom et chaque colonne du texte des puces, ou entre les colonnes entre parenthèses. Vide : un tiret, ou une virgule entre parenthèses. Une virgule ou un point-virgule est suivi d’un espace, et tout autre texte est entouré d’espaces."), None, None),
    ("summary", "@text", ("Selections summary", "Résumé des sélections"),
     ("A text column that FlexLookup fills with the selected records' chip text, separated by semicolons, whenever someone changes the selection in this field, and from then on whenever the Lookup columns change while the record is open. It isn't written when a record opens or when the Lookup columns change outside the form, so fill existing records once. Secured chip text columns are left out, anyone who can read this column can read the text, and people who can't edit it can't change the selection.",
      "Une colonne de texte que FlexLookup remplit avec le texte des puces des enregistrements sélectionnés, séparés par des points-virgules, chaque fois que quelqu’un change la sélection dans ce champ et, par la suite, chaque fois que les colonnes Lookup changent tant que l’enregistrement est ouvert. Elle n’est pas écrite à l’ouverture d’un enregistrement ni quand les colonnes Lookup changent hors du formulaire : remplissez donc une fois les enregistrements existants. Les colonnes sécurisées du texte des puces sont omises, quiconque peut lire cette colonne peut lire le texte, et les personnes qui ne peuvent pas la modifier ne peuvent pas changer la sélection."), None, None),
    ("rowColumns", "SingleLine.Text", ("Row details", "Détails des lignes"),
     ("Lookup mode only. Up to 5 columns shown under each record in the list, separated by commas. Blank uses the view's or FetchXML's columns.",
      "Mode Recherche uniquement. Jusqu’à 5 colonnes affichées sous chaque enregistrement de la liste, séparées par des virgules. Vide : les colonnes de la vue ou du FetchXML."), None, None),
    ("moreChips", "Enum", ("+N", "+N"),
     ("Lookup mode only. On: selections stay on one line and the rest go behind +N. Off: every selection stays visible.",
      "Mode Recherche uniquement. Activé : les sélections restent sur une ligne et les autres passent derrière +N. Désactivé : toutes les sélections restent visibles."),
     [("On", "On", "Activé"), ("Off", "Off", "Désactivé")], "0"),
    ("checkboxes", "Enum", ("Checkboxes", "Cases à cocher"),
     ("Lookup mode only. On: tick several records in the list without reopening it.",
      "Mode Recherche uniquement. Activé : cochez plusieurs enregistrements dans la liste sans la rouvrir."),
     [("Off", "Off", "Désactivé"), ("On", "On", "Activé")], "0"),
    ("searchRow", "Enum", ("Search row", "Ligne de recherche"),
     ("Lookup mode only. When the search box shows once something is selected. Always. On hover: while the mouse is over the field or it has the focus. On click: once the field is clicked or has the focus. An empty field always shows it.",
      "Mode Recherche uniquement. Quand la zone de recherche s’affiche une fois un enregistrement sélectionné. Toujours. Au survol : quand la souris est sur le champ ou qu’il a le focus. Au clic : une fois le champ cliqué ou quand il a le focus. Un champ vide l’affiche toujours."),
     [("Always", "Always", "Toujours"), ("OnHover", "On hover", "Au survol"), ("OnClick", "On click", "Au clic")], "0"),
    ("searchIcon", "Enum", ("Magnifier", "Loupe"),
     ("Lookup mode only. Where the magnifier shows while Search row hides the search box. With the search row: it shows and hides with the search box. Always, in the bottom corner: it stays at the end of the last row of selected records, and moves down into the search box when it opens.",
      "Mode Recherche uniquement. Où la loupe s’affiche quand Ligne de recherche masque la zone de recherche. Avec la ligne de recherche : elle s’affiche et se masque avec la zone de recherche. Toujours, dans le coin inférieur : elle reste au bout de la dernière ligne des enregistrements sélectionnés et descend dans la zone de recherche quand celle-ci s’ouvre."),
     [("WithSearchRow", "With the search row", "Avec la ligne de recherche"), ("BottomCorner", "Always, in the bottom corner", "Toujours, dans le coin inférieur")], "0"),
    ("openOnClick", "Enum", ("Open list on click", "Ouvrir la liste au clic"),
     ("Lookup mode only. On: the first click shows the records instead of \"Type to search\".",
      "Mode Recherche uniquement. Activé : le premier clic affiche les enregistrements au lieu de « Tapez pour rechercher »."),
     [("Off", "Off", "Désactivé"), ("On", "On", "Activé")], "0"),
    ("recentRecords", "Enum", ("Recent records", "Enregistrements récents"),
     ("Lookup mode only. Show: a click in the empty search box first lists the records you opened recently, like the native lookup.",
      "Mode Recherche uniquement. Afficher : un clic dans la zone de recherche vide affiche d’abord les enregistrements ouverts récemment, comme la recherche native."),
     [("Show", "Show", "Afficher"), ("Hide", "Hide", "Masquer")], "0"),
    ("listHeader", "SingleLine.Text", ("List header", "En-tête de la liste"),
     ("Lookup mode only. The heading at the top of the list. Blank: the table's plural name. label: the field's label on the form. blank: the heading bar without text. none: no heading bar, except over recent records, where it holds the All records switch. Any other text shows as entered, and after Recent over recent records. With Checkboxes On, the bar also shows the number selected.",
      "Mode Recherche uniquement. Le titre en haut de la liste. Vide : le nom pluriel de la table. label : l’étiquette du champ sur le formulaire. blank : la barre de titre sans texte. none : aucune barre de titre, sauf au-dessus des enregistrements récents, où elle contient le bouton Tous les enregistrements. Tout autre texte s’affiche tel quel, et après Récents au-dessus des enregistrements récents. Avec Cases à cocher activé, la barre affiche aussi le nombre sélectionné."), None, None),
    ("placeholder", "SingleLine.Text", ("Placeholder", "Texte indicatif"),
     ("Lookup mode only. Text in the empty search box. Blank: \"Look for\" and the column's name when the field can hold only one record, \"Select or search options\" when it can hold several. \"Select or search options\" entered here shows in each user's language, English or French. Any other text shows as entered.",
      "Mode Recherche uniquement. Texte de la zone de recherche vide. Vide : « Rechercher » et le nom de la colonne quand le champ ne peut contenir qu’un enregistrement, « Sélectionner ou rechercher des options » quand il peut en contenir plusieurs. « Sélectionner ou rechercher des options » saisi ici s’affiche dans la langue de chaque utilisateur, anglais ou français. Tout autre texte s’affiche tel quel."), None, None),
    ("searchFrom", "Enum", ("Search from", "Rechercher à partir de"),
     ("Lookup mode only. Characters typed before searching. Default uses the environment setting (2 characters).",
      "Mode Recherche uniquement. Caractères tapés avant la recherche. Par défaut : le paramètre de l’environnement (2 caractères)."),
     [("Default", "Default", "Par défaut"), ("One", "1 character", "1 caractère"),
      ("Two", "2 characters", "2 caractères"), ("Three", "3 characters", "3 caractères")], "0"),
    ("searchDelay", "Whole.None", ("Search delay (ms)", "Délai de recherche (ms)"),
     ("Lookup mode only. Wait after typing stops before searching, 250 to 3000. Blank uses the environment setting.",
      "Mode Recherche uniquement. Attente après la frappe avant la recherche, de 250 à 3000. Vide : le paramètre de l’environnement."), None, None),
    ("viewId", "SingleLine.Text", ("View", "Vue"),
     ("ID of the lookup view used for results. Blank uses the field's view on the form. Use View or FetchXML, not both.",
      "ID de la vue de recherche utilisée pour les résultats. Vide : la vue du champ sur le formulaire. Utilisez Vue ou FetchXML, pas les deux."), None, None),
    ("fetchXml", "Multiple", ("FetchXML", "FetchXML"),
     ("A FetchXML query on the lookup table that picks and orders the records, in place of View. Condition values can use {value1} to {value3}, {currentuser} and {recordid}. Its top and count are ignored: Option limit and paging apply.",
      "Une requête FetchXML sur la table de recherche qui choisit et trie les enregistrements, à la place de Vue. Les valeurs des conditions peuvent utiliser {value1} à {value3}, {currentuser} et {recordid}. Ses attributs top et count sont ignorés : Limite d’options et la pagination s’appliquent."), None, None),
    ("searchColumns", "SingleLine.Text", ("Search columns", "Colonnes de recherche"),
     ("Lookup mode only. Up to 10 single line of text columns the typed text is matched against, separated by commas. Blank uses the Quick Find view's columns.",
      "Mode Recherche uniquement. Jusqu’à 10 colonnes de texte (Une seule ligne de texte) comparées au texte tapé, séparées par des virgules. Vide : les colonnes de la vue Recherche rapide."), None, None),
    ("match", "Enum", ("Match", "Correspondance"),
     ("Lookup mode only. How typed text finds records. Begins with: like the native lookup. All words: also finds records where each typed word, in any order, begins one of the search columns. Contains: the text can be anywhere in a search column, which is slower on large tables.",
      "Mode Recherche uniquement. Comment le texte tapé trouve les enregistrements. Commence par : comme la recherche native. Tous les mots : trouve aussi les enregistrements dont chaque mot tapé, dans n’importe quel ordre, commence une des colonnes de recherche. Contient : le texte peut se trouver n’importe où dans une colonne de recherche, ce qui est plus lent sur les grandes tables."),
     [("BeginsWith", "Begins with", "Commence par"), ("AllWords", "All words", "Tous les mots"), ("Contains", "Contains", "Contient")], "0"),
    ("filterField", "Lookup.Simple", ("Filter by field", "Filtrer par champ"),
     ("Another lookup on this form whose value filters the records.",
      "Une autre recherche de ce formulaire dont la valeur filtre les enregistrements."), None, None),
    ("filterColumn", "SingleLine.Text", ("Filter column", "Colonne de filtre"),
     ("Lookup column on this field's table that must match Filter by field.",
      "Colonne de recherche de la table de ce champ qui doit correspondre à Filtrer par champ."), None, None),
    ("filterChange", "Enum", ("When the filter changes", "Quand le filtre change"),
     ("When Filter by field changes: keep the selections, or remove the ones that no longer match. Filter values and Extra filter never remove selections.",
      "Quand Filtrer par champ change : garder les sélections, ou retirer celles qui ne correspondent plus. Les valeurs de filtre et le filtre supplémentaire ne retirent jamais de sélections."),
     [("Keep", "Keep selections", "Garder les sélections"), ("Clear", "Remove selections that don't match", "Retirer les sélections qui ne correspondent pas")], "0"),
    ("filterEmpty", "Enum", ("When the filter is empty", "Quand le filtre est vide"),
     ("Show all records, or none until Filter by field and the filter values used in the FetchXML have a value, and until the record is saved when the FetchXML uses {recordid}.",
      "Afficher tous les enregistrements, ou aucun tant que Filtrer par champ ou l’une des valeurs de filtre utilisées dans le FetchXML est vide, ou que l’enregistrement n’est pas encore sauvegardé quand le FetchXML utilise {recordid}."),
     [("ShowAll", "Show all records", "Afficher tous les enregistrements"), ("ShowNone", "Show no records", "N’afficher aucun enregistrement")], "0"),
    *value_settings,
    ("extraFilter", "@text", ("Extra filter", "Filtre supplémentaire"),
     ("A text column that a form script fills with a FetchXML <filter> on the lookup table. FlexLookup adds it to the view or FetchXML. In the script, call setSubmitMode(\"never\") on the column so the filter isn't saved with the record.",
      "Une colonne de texte qu’un script de formulaire remplit avec un <filter> FetchXML sur la table de recherche. FlexLookup l’ajoute à la vue ou au FetchXML. Dans le script, appelez setSubmitMode(\"never\") sur la colonne pour que le filtre ne soit pas sauvegardé avec l’enregistrement."), None, None),
    ("newButton", "Enum", ("New", "Nouveau"),
     ("Lookup mode only. What New opens. Default and Quick create form: the quick create form, or the main form in a dialog when there is none. Hide, and no strip at the bottom of the list: the list ends after its last record, and the strip comes back only to hold More...",
      "Mode Recherche uniquement. Ce que Nouveau ouvre. Par défaut et Formulaire de création rapide : le formulaire de création rapide ou, s’il n’y en a pas, le formulaire principal dans une boîte de dialogue. Masquer, sans bande au bas de la liste : la liste se termine après son dernier enregistrement, et la bande ne revient que pour afficher Plus..."),
     [("Default", "Default", "Par défaut"), ("Dialog", "Main form in a dialog", "Formulaire principal dans une boîte de dialogue"),
      ("QuickCreate", "Quick create form", "Formulaire de création rapide"), ("NewWindow", "New window", "Nouvelle fenêtre"),
      ("Hide", "Hide", "Masquer"), ("NoStrip", "Hide, and no strip at the bottom of the list", "Masquer, sans bande au bas de la liste")], "0"),
    ("advancedLookup", "Enum", ("Advanced lookup", "Recherche avancée"),
     ("Dropdown, Radio buttons and Buttons only. Whether More... opens Advanced lookup once the list holds Option limit records. Show: not while Filter by field, FetchXML or Extra filter narrows the list. Hide: More... only loads the rest of a short list. Show, also when filtered: keeps it and applies the same filter in Advanced lookup, except when the FetchXML uses link-entity, or a condition with entityname or valueof, which Advanced lookup can't apply. With FetchXML, Advanced lookup starts from the field's view on the form, or else the table's default lookup view, so it can't show records that view leaves out, such as inactive ones.",
      "Liste déroulante, Boutons radio et Boutons uniquement. Indique si Plus... ouvre la recherche avancée quand la liste atteint la Limite d’options. Afficher : pas quand Filtrer par champ, FetchXML ou Filtre supplémentaire restreint la liste. Masquer : Plus... charge seulement le reste d’une courte liste. Afficher, même avec un filtre : la garde et y applique le même filtre, sauf si le FetchXML utilise link-entity, ou une condition avec entityname ou valueof, que la recherche avancée ne peut pas appliquer. Avec FetchXML, la recherche avancée part de la vue du champ sur le formulaire, ou sinon de la vue de recherche par défaut de la table : elle ne peut pas montrer les enregistrements que cette vue exclut, comme les inactifs."),
     [("Show", "Show", "Afficher"), ("Hide", "Hide", "Masquer"), ("Filtered", "Show, also when filtered", "Afficher, même avec un filtre")], "0"),
    ("chipClick", "Enum", ("Chip click", "Clic sur une puce"),
     ("Lookup mode only. What clicking a selected record does.", "Mode Recherche uniquement. Ce que fait un clic sur un enregistrement sélectionné."),
     [("SameWindow", "Open in the same window", "Ouvrir dans la même fenêtre"), ("NewWindow", "Open in a new window", "Ouvrir dans une nouvelle fenêtre"),
      ("Dialog", "Open in a dialog", "Ouvrir dans une boîte de dialogue"), ("Off", "Nothing", "Rien")], "0"),
    ("showIcon", "Enum", ("Table icons", "Icônes de la table"),
     ("Lookup mode only. Show: chips and list rows show the table's icon, as in the native lookup. Hide: no icons.",
      "Mode Recherche uniquement. Afficher : les puces et les lignes de la liste affichent l’icône de la table, comme la recherche native. Masquer : aucune icône."),
     [("Show", "Show", "Afficher"), ("Hide", "Hide", "Masquer")], "0"),
    ("layout", "Enum", ("Layout", "Disposition"),
     ("Radio buttons and Buttons. Default: radio buttons one per line, buttons side by side.",
      "Boutons radio et Boutons. Par défaut : les boutons radio un par ligne, les boutons côte à côte."),
     [("Default", "Default", "Par défaut"), ("Vertical", "One per line", "Un par ligne"), ("Horizontal", "Side by side", "Côte à côte")], "0"),
    ("optionLimit", "Whole.None", ("Option limit", "Limite d’options"),
     ("Dropdown, Radio buttons and Buttons: most records listed, 1 to 200. Blank uses 100. Records past the limit are reached through More... when it's shown.",
      "Liste déroulante, Boutons radio et Boutons : nombre maximal d’enregistrements, de 1 à 200. Vide : 100. Les enregistrements au-delà de la limite sont accessibles avec Plus... quand il est affiché."), None, None),
]

def prop_xml(name, kind, default, values):
    usage = "bound" if kind == "Lookup.Simple" or name in bound_settings else "input"
    required = "true" if name == "lookup1" else "false"
    of_type = f'of-type-group="{kind[1:]}"' if kind.startswith("@") else f'of-type="{kind}"'
    attrs = f'name="{name}" display-name-key="{name}_Name" description-key="{name}_Desc" {of_type} usage="{usage}" required="{required}"'
    if default is not None:
        attrs += f' default-value="{default}"'
    if not values:
        return f"    <property {attrs} />"
    inner = "\n".join(f'      <value name="{v}" display-name-key="{name}_{v}">{i}</value>' for i, (v, _, _) in enumerate(values))
    return f"    <property {attrs}>\n{inner}\n    </property>"

props = [f'    <type-group name="{g}">' + "".join(f"<type>{t}</type>" for t in types) + "</type-group>" for g, types in groups.items()]
props += [prop_xml(n, "Lookup.Simple", None, None) for n, *_ in slots]
props += [prop_xml(n, t, d, v) for n, t, _, _, v, d in settings]
manifest = f'''<?xml version="1.0" encoding="utf-8"?>
<manifest>
  <control namespace="KV" constructor="FlexLookup" version="{VERSION}" display-name-key="ControlName" description-key="ControlDescription" control-type="standard">
{chr(10).join(props)}
    <resources>
      <code path="index.ts" order="1" />
      <css path="css/flexlookup.css" order="1" />
      <resx path="strings/FlexLookup.1033.resx" version="{VERSION}" />
      <resx path="strings/FlexLookup.1036.resx" version="{VERSION}" />
    </resources>
    <feature-usage>
      <uses-feature name="Utility" required="true" />
      <uses-feature name="WebAPI" required="true" />
    </feature-usage>
  </control>
</manifest>
'''
(ROOT / "ControlManifest.Input.xml").write_text(manifest, encoding="utf-8", newline="\n")

def resx(lang):
    i = 0 if lang == 1033 else 1
    entries = [("ControlName", ("FlexLookup", "FlexLookup")),
               ("ControlDescription", (f"A lookup that can hold several records across up to {SLOTS} lookup columns, shown as a lookup, dropdown, radio buttons or buttons.",
                                       f"Une recherche qui peut contenir plusieurs enregistrements dans jusqu’à {SLOTS} colonnes de recherche, affichée comme une recherche, une liste déroulante, des boutons radio ou des boutons."))]
    for name, en_name, fr_name, en_desc, fr_desc in slots:
        entries += [(f"{name}_Name", (en_name, fr_name)), (f"{name}_Desc", (en_desc, fr_desc))]
    for name, _, names, descs, values, _ in settings:
        entries += [(f"{name}_Name", names), (f"{name}_Desc", descs)]
        for v, en, fr in values or []:
            entries.append((f"{name}_{v}", (en, fr)))
    data = "\n".join(f'  <data name={quoteattr(k)} xml:space="preserve">\n    <value>{escape(v[i])}</value>\n  </data>' for k, v in entries)
    return f'''<?xml version="1.0" encoding="utf-8"?>
<root>
  <resheader name="resmimetype">
    <value>text/microsoft-resx</value>
  </resheader>
  <resheader name="version">
    <value>2.0</value>
  </resheader>
  <resheader name="reader">
    <value>System.Resources.ResXResourceReader, System.Windows.Forms, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b77a5c561934e089</value>
  </resheader>
  <resheader name="writer">
    <value>System.Resources.ResXResourceWriter, System.Windows.Forms, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b77a5c561934e089</value>
  </resheader>
{data}
</root>
'''

(ROOT / "strings").mkdir(exist_ok=True)
for lang in (1033, 1036):
    (ROOT / "strings" / f"FlexLookup.{lang}.resx").write_text(resx(lang), encoding="utf-8", newline="\n")

solution = PROJECT / "solution" / "src" / "Other" / "Solution.xml"
solution.write_bytes(re.sub(rb"<Version>[^<]*</Version>", f"<Version>{VERSION}.0</Version>".encode(), solution.read_bytes(), count=1))
print(len(props) - len(groups), "properties")
