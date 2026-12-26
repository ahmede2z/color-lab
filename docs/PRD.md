# ColorLab
## Product Requirements Document (PRD)

**Version:** 3.0 — Final Consolidated Product Requirements  
**Status:** Product scope and approved requirements consolidated; technical implementation decisions remain subject to engineering review.  
**Supersedes:** ColorLab_Master_PRD_v2.md  

**Document purpose:** Define the product vision, user experience, functional requirements, and expected behavior of ColorLab for a software engineer or development team.

**Document type:** Complete product requirements and functional specification.  
**Implementation guidance:** This PRD defines the product requirements, workflows, constraints, and acceptance expectations. It does not force a particular programming language, framework, database, or technical architecture. Engineering proposals must demonstrate compliance with this PRD.

---

## 1. Product Overview

### 1.1 Product Name
**ColorLab**

### 1.2 Product Concept
ColorLab is a practical color formulation and technical reference management application designed initially for personal use by a textile printing professional.

The system should help the user create, calculate, record, compare, adjust, and reuse color formulations and printing-paste recipes. It should bring relevant color information, formulation calculations, substrate considerations, and technical reference documents together in one organized workspace.

ColorLab should be designed around real textile-printing workflows rather than as a general-purpose color picker. It should support the user's work in matching target colors, preparing printing-paste formulations, recording production knowledge, and improving the consistency and repeatability of results.

The first release is intended for one primary user. However, the product should be planned so that it can grow later into a more comprehensive professional application and potentially support additional users and broader business needs.

### 1.3 Main Product Goals

ColorLab should:

1. Make color formulation and recipe calculations easier, faster, and more consistent.
2. Help the user work toward a target color, including Pantone references and other supplied color standards.
3. Support formulations used in textile printing, especially water-based printing pastes.
4. Account for differences caused by fabric, substrate, and other relevant working conditions.
5. Save formulations and their associated results so they can be reviewed, adjusted, and reused.
6. Keep technical documents, supplier data sheets, and other reference materials organized and accessible.
7. Reduce repeated manual calculations and reliance on scattered notes or separate files.
8. Present professional tools in a clear, simple interface that does not overwhelm the user.
9. Support Arabic and English so the user can work comfortably in either language.
10. Leave room for future expansion without making the initial experience unnecessarily complicated.

---

## 2. Intended User and Usage Context

### 2.1 Primary User
The initial user is a textile printing professional with practical knowledge of textile printing, color preparation, printing-paste formulation, and production requirements.

The product should therefore use relevant textile-printing terminology and provide meaningful technical information. It should not assume that the user is a beginner in textile printing.

### 2.2 Initial Usage
- The application is initially personal and intended for one primary user.
- The user should be able to build a personal library of colors, recipes, materials, and technical references.
- The application should support daily practical work, not just occasional calculations.
- Future growth may include additional users, more advanced professional workflows, and broader organizational use.

---

## 3. Product Experience and Navigation

### 3.1 General Interface Principle
The interface must be clean, professional, and easy to navigate.

The user does not want a crowded screen containing many unrelated tools at once. ColorLab should organize its capabilities into clear sections or modules. Each major function should have its own dedicated workspace or screen, with a logical path between related tasks.

The home screen should provide a clear overview and direct access to the main areas without displaying every tool simultaneously.

### 3.2 Suggested Main Sections
The product should organize its main capabilities into distinct sections, such as:

- Dashboard / Home
- Color Formulation
- Pantone and Color Matching
- Printing Paste Formulation
- Fabric & Substrate Compensation
- Formula and Recipe Library
- Materials and Colorants
- Technical References / Document Library
- History and Previous Work
- Settings and Language

These are functional areas, not a requirement to display every section as a separate permanent menu item. The final navigation should remain simple and coherent.

### 3.4 Opening Welcome Experience

### Purpose
Give the application a personal and welcoming identity when the user opens ColorLab.

### Required Behavior
- When the application is launched, show a refined ColorLab opening animation lasting **exactly four seconds**.
- The opening should introduce the ColorLab identity and display the exact welcome message: **“Eng Abdelrahman Sayed”**.
- The visual style must be elegant, calm, understated, and professional. Use smooth, subtle transitions; avoid flashy effects, rapid movement, loud visual effects, or unnecessary decoration.
- The welcome experience should feel appropriate for a professional textile color and printing application.
- The welcome message must remain clear and easy to read.
- At the end of the four-second experience, the application should transition automatically to the main dashboard.
- The user should not need to click a button or dismiss a dialog to continue.
- Keep the name exactly as specified, including the title “Eng”.

### Approved Visual Direction
The agreed visual concept is a clean, premium-looking ColorLab identity:
- A refined ColorLab logo and wordmark are the main visual focus.
- Use a restrained color identity inspired by the printing color world, including Cyan, Magenta, Yellow, and dark neutral tones.
- A subtle textile or printing-related background may be used, provided it does not compete with the logo or welcome message.
- The overall composition should feel balanced, modern, and uncluttered.
- The design should prioritize readability and a calm first impression over decorative effects.

### Suggested Four-Second Sequence
This sequence describes the intended visual experience, not a technical animation specification:
1. **Opening moment:** The ColorLab logo begins to appear against a deep, elegant background.
2. **Brand reveal:** The logo and ColorLab name become fully visible through a soft transition.
3. **Welcome reveal:** The screen transitions gently to the brighter ColorLab welcome composition, revealing “Welcome to ColorLab” and **“Eng Abdelrahman Sayed”**.
4. **Final hold and transition:** The completed welcome screen remains clear and composed, then the application opens the main dashboard automatically at the end of the four seconds.

The four-second duration includes the full opening sequence and the automatic transition to the dashboard.

### 3.3 Contextual Help
The application should help the user understand tools and terminology without filling the interface with long instructions.

Where practical:
- Important English tool names and technical terms should have Arabic translations.
- Hovering over, selecting, or otherwise requesting help for a tool should reveal a short Arabic explanation of what it does and when it is useful.
- Explanations should be concise and practical.
- Help should be available without interrupting the user's current task.

---

## 4. Language Requirements

### 4.1 Arabic and English Support
ColorLab must support both Arabic and English.

The user should be able to switch the application language. The language choice should apply consistently across navigation, labels, buttons, forms, messages, and help content.

### 4.2 Technical Terminology
Textile-printing terminology is often used in English even when the user is working in Arabic. The product should therefore handle technical terms thoughtfully.

Expected behavior:
- Allow the interface to be used in Arabic or English.
- Where useful, show an English technical term alongside its Arabic equivalent.
- Provide a short Arabic explanation for technical tools and terms when requested.
- Avoid awkward literal translations of established industry terminology.
- Keep names of standards, material grades, product names, and technical references recognizable.

### 4.3 Language Consistency
Changing the interface language should not change saved recipe values, material names, color identifiers, reference codes, or calculation results.

---

## 5. Core Functional Modules

## 5.1 Color Formulation Workspace

### Purpose
Provide a dedicated workspace for creating and adjusting color formulations based on a target color and the materials available to the user.

### Required Capabilities
The user should be able to:

- Start a new color formulation.
- Enter or select a target color.
- Identify the colorants or base materials used in the formulation.
- Enter the quantities or proportions of the selected materials.
- Calculate the formulation totals and proportions.
- Adjust individual ingredients and review the updated formulation.
- Save a formulation with a meaningful name or reference.
- Add notes about the formulation and its outcome.
- Reopen, edit, duplicate, and reuse saved formulations.
- Compare a new formulation with a previously saved one.
- Keep a record of formulation changes where relevant.

### Formulation Information
A saved formulation should be able to contain relevant information such as:

- Formula name or reference number.
- Target color or color reference.
- Ingredients or colorants.
- Quantity of each ingredient.
- Total formulation quantity.
- Ingredient percentages or proportions.
- Date created or last updated.
- Relevant material or supplier information.
- Fabric or substrate information, when applicable.
- Practical notes and observed results.

The application should make it clear which values are entered by the user and which values are calculated.

---

## 5.2 Pantone and Standard Color Matching

### Purpose
Help the user work with Pantone colors and other recognized or user-supplied color references when preparing textile-printing formulations.

### Required Capabilities
The user should be able to:

- Search for or select a Pantone reference.
- Enter a Pantone code manually when needed.
- View the selected color reference and its identifying information.
- Use the selected reference as the target for a new formulation.
- Save formulations against the relevant Pantone code.
- Reopen previous formulations associated with the same color reference.
- Record practical adjustments made to achieve the desired printed result.

### Pantone and Color Reference Handling
- The system should preserve the exact reference code entered or selected by the user.
- It should distinguish between a standard color reference and the user's actual printing formulation.
- A Pantone reference should not be treated as a guaranteed printing recipe.
- The user must be able to record the formulation that was actually prepared and the result achieved in practice.
- The system should allow the user to add their own color references when a required reference is not available in the application's existing selection options.

### Important User Workflow
A typical workflow should allow the user to select or enter a target Pantone color, open a formulation workspace for that target, prepare or adjust a recipe, and save the resulting formulation for future use.

---

## 5.3 Printing Paste Formulation

### Purpose
Provide a dedicated area for preparing and calculating textile-printing paste formulations, with particular attention to the user's water-based transparent printing paste workflow.

### Required Capabilities
The user should be able to:

- Start a new printing-paste formulation.
- Identify the paste or base being used.
- Add the required colorants and other formulation ingredients.
- Enter quantities or proportions for each ingredient.
- Specify the desired total batch quantity.
- Calculate ingredient quantities and percentages.
- Adjust the recipe and recalculate the result.
- Save the recipe for future use.
- Record the intended application and practical observations.
- Reopen and modify previous recipes.

### Formulation Types and Context
The product must support all 16 approved printing-paste and ink-system categories listed in Section 15.6 from the beginning of the product data model. Prediction and calibration may be introduced gradually by system, but the architecture and user data model must not restrict future support. The user's current transparent water-based workflow is an important initial use case, not the limit of the product scope.

The system must not assume that every recipe uses the same base, compatibility rules, process behavior, or ingredient rules. The formulation context must always be explicit.

### Calculation and Recipe Presentation
For each formulation, the user should be able to understand:

- The total required batch quantity.
- The quantity of every ingredient.
- Each ingredient's share of the total.
- The overall formulation total.
- Whether the entered quantities and calculated total are consistent.

The application should present the recipe in a practical format that can be used while preparing a batch.

### Recipe Records
A saved printing-paste recipe should be able to include:
- Recipe name or reference.
- Paste/base type.
- Ingredient list.
- Ingredient quantities and percentages.
- Total batch quantity.
- Target color or color reference, if relevant.
- Fabric or substrate, if relevant.
- Date and revision information.
- Preparation notes.
- Printing or evaluation notes.
- Relevant technical reference documents.

---

## 5.4 Fabric & Substrate Compensation

### Purpose
Help the user account for the effect of different fabrics and substrates on the appearance and practical result of a printed color.

The same formulation may not produce the same visual result on every fabric or substrate. ColorLab should therefore treat the fabric or substrate as an important part of the formulation context rather than assuming that a recipe is independent of the material being printed.

### Required Capabilities
The user should be able to:

- Identify the fabric or substrate used for a formulation or color-matching task.
- Record relevant substrate information.
- Associate a formulation with a specific fabric or substrate.
- Record differences observed when the same or similar formulation is used on different substrates.
- Save substrate-related adjustments and notes.
- Compare formulation records associated with different fabrics or substrates.
- Reuse previous substrate-specific knowledge when working on a similar task.

### Substrate Information
The product should allow relevant material information to be recorded, such as:
- Fabric or substrate name.
- Material composition, where known.
- Color of the unprinted substrate.
- Other relevant characteristics supplied by the user.
- Supplier or material reference, where applicable.
- Notes about the observed effect on the printed color.

The information fields should be appropriate to the user's workflow and should not force the user to provide details that are unavailable.

### Compensation Records
Where the user makes an adjustment because of a fabric or substrate difference, the system should allow that adjustment and its reason to be recorded.

The user should be able to understand which formulation was the original reference, which substrate it was intended for, what adjustment was made, and what result was observed.

### Important Principle
Substrate compensation should support the user's practical decisions. The system must not present an estimated adjustment as a guaranteed final color match. The user should be able to record and evaluate the actual printed result.

---

## 5.5 Formula and Recipe Library

### Purpose
Provide one organized place for the user's saved color formulations and printing-paste recipes.

### Required Capabilities
The user should be able to:

- View all saved formulations and recipes.
- Search by name or reference.
- Find records by Pantone code or other color reference.
- Filter records by relevant categories, such as formulation type, paste/base, fabric, or substrate.
- Open a saved record and review its full details.
- Edit a record.
- Duplicate a record to create a new variation without losing the original.
- Add notes and practical results.
- Identify previous versions or revisions where available.

### Record Relationships
Where relevant, a formulation should be connected to its associated:
- Target color or Pantone reference.
- Printing-paste recipe.
- Fabric or substrate.
- Materials and colorants.
- Supplier information.
- Technical reference documents.
- Practical observations and adjustments.

The user should be able to move between related records without having to search for each item independently.

---

## 5.6 Materials and Colorants Library

### Purpose
Maintain an organized record of the materials used in formulations.

### Required Capabilities
The user should be able to:

- Add and maintain a personal list of colorants, bases, pastes, and other formulation materials.
- Record material names and recognizable product or supplier references.
- Add relevant product information and notes.
- Associate materials with supplier information where applicable.
- Link materials to technical data sheets and other reference documents.
- Select saved materials when preparing a new formulation.
- Update material information without losing the history of formulations in which the material was used, where practical.

### Material Information
A material record should support relevant information such as:
- Material or product name.
- Material category.
- Supplier or manufacturer.
- Product code or reference.
- Relevant technical characteristics.
- Notes about use in textile printing.
- Associated data sheets and documents.

The application should allow the user to maintain their own material library rather than relying only on a fixed list of predefined products.

---

## 5.7 Technical References and Document Library

### Purpose
Allow the user to upload, organize, and access technical documents from inside ColorLab.

This is an important part of the product. The user must have a place within the application to keep data sheets and other references that support formulation and production decisions.

### Required Capabilities
The user should be able to:

- Upload technical data sheets.
- Upload supplier documents and product information.
- Upload other relevant technical references and working documents.
- View a list of uploaded documents.
- Open and review a document from within the application where supported.
- Search for documents by name or relevant information.
- Organize documents into useful categories.
- Add a title, description, tags, and notes to a document.
- Associate a document with a material, supplier, formulation, or other relevant record.
- Replace or update a document while keeping its association with the relevant record clear.
- Return to a document later without having to locate it outside the application.

### Document Categories
The library should be flexible enough to organize references such as:
- Colorant data sheets.
- Printing-paste and base data sheets.
- Chemical and auxiliary product data sheets.
- Supplier technical documents.
- Product specifications.
- Color standards and reference documents.
- Internal notes and other working references.

These categories should be manageable and should not restrict the user to only the examples listed above.

### Document Details
A document record should be able to include:
- Document name.
- Document category.
- Supplier or manufacturer.
- Related material or product.
- Document date or version, if known.
- Description and tags.
- User notes.
- Upload date.
- Related formulations or recipes, where applicable.

### Relationship to Formulation Work
When the user is working on a formulation or material, relevant technical documents should be easy to access from that context.

The document library should not be an isolated file-storage area. It should support the user's actual formulation and material-management workflows.

---

## 5.8 History and Previous Work

### Purpose
Help the user review earlier work and learn from previous formulation attempts.

### Required Capabilities
The user should be able to:
- Review recently created or updated formulations.
- Reopen previous color-matching tasks.
- Review earlier recipe variations.
- Identify adjustments made to a formulation.
- Compare saved versions or variations.
- Review practical notes and results.
- Reuse a previous formulation as the starting point for a new task.

The system should help preserve useful working knowledge rather than allowing successful formulations and important adjustments to disappear among unrelated records.

---

## 6. Typical User Workflows

The following workflows describe how the product should behave from the user's point of view.

### Workflow A: Create a Formulation for a Pantone Color
1. The user opens the Pantone and Color Matching area.
2. The user searches for or enters a Pantone code.
3. The system displays the selected reference.
4. The user starts a new formulation based on that target.
5. The user selects the relevant materials and enters quantities.
6. The system calculates the formulation totals and proportions.
7. The user adjusts the formulation as needed.
8. The user records the fabric or substrate, if relevant.
9. The user adds notes about the preparation and printed result.
10. The user saves the formulation for future reference.

### Workflow B: Prepare a Water-Based Transparent Printing Paste
1. The user opens the Printing Paste Formulation area.
2. The user selects or identifies the transparent water-based paste/base.
3. The user specifies the required batch quantity.
4. The user adds the colorants and other relevant ingredients.
5. The user enters the quantities or proportions.
6. The system calculates the full recipe.
7. The user reviews and adjusts the recipe.
8. The user saves the recipe with a name or reference.
9. The user records any relevant printing observations.

### Workflow C: Account for a Different Fabric or Substrate
1. The user opens an existing formulation or starts a new one.
2. The user selects or records the intended fabric or substrate.
3. The user reviews any previous records associated with that material, if available.
4. The user makes the required practical adjustment.
5. The system allows the original formulation and the adjusted version to remain distinguishable.
6. The user records the adjustment and observed result.
7. The user saves the substrate-specific formulation for future use.

### Workflow D: Upload and Use a Technical Data Sheet
1. The user opens the Technical References / Document Library.
2. The user uploads a data sheet or technical document.
3. The user adds its name, category, supplier, and other available information.
4. The user associates it with the relevant material or product.
5. The document becomes available in the document library.
6. When preparing a related formulation, the user can access the associated document from the relevant context.

### Workflow E: Reuse a Previous Recipe
1. The user opens the Formula and Recipe Library.
2. The user searches for a previous formulation.
3. The user opens the saved record and reviews its ingredients, quantities, substrate, and notes.
4. The user duplicates the record to preserve the original.
5. The user changes the required values.
6. The system recalculates the formulation.
7. The user saves the new variation as a separate record.

---

## 7. Dashboard and Home Screen

### Purpose
Give the user a simple starting point and quick access to common tasks.

### Expected Content
The home screen may include:
- Shortcuts to the main functional areas.
- A clear action to start a new formulation.
- A clear action to start a new printing-paste recipe.
- Recently opened or updated records.
- Quick access to saved formulations and technical references.
- Useful recent activity.

### Design Requirements
- Keep the dashboard uncluttered.
- Prioritize common tasks.
- Avoid displaying every available tool or calculation on the home screen.
- Use clear labels and recognizable navigation.
- Allow the user to reach each major workspace without unnecessary steps.

---

## 8. Search, Filtering, and Organization

Search should help the user find saved information quickly as the personal library grows.

The user should be able to search and, where appropriate, filter:
- Formulations and recipes.
- Pantone codes and color references.
- Materials and colorants.
- Fabrics and substrates.
- Suppliers.
- Technical documents.
- Previous work and saved variations.

Search should support recognizable names and references, not require the user to remember exactly where an item was stored.

---

## 9. Data Quality and User Control

The application should make the status and origin of information clear.

### Required Principles
- Distinguish user-entered values from calculated values.
- Preserve the exact names and reference codes entered by the user.
- Avoid silently changing saved formulation values.
- Make it clear when a record is a copy or variation of another record.
- Keep original formulations available when the user creates a modified version.
- Allow optional information to remain blank when the user does not have it.
- Avoid presenting estimates or recorded observations as guaranteed production results.
- Keep notes and practical observations connected to the relevant formulation or material.

---

## 10. Usability and Product Quality Requirements

### 10.1 Ease of Use
The application should be practical for repeated daily use. Common tasks should be understandable without requiring the user to consult a manual.

### 10.2 Clarity
Every major screen should make clear:
- What task the user is performing.
- What information is required.
- What information is optional.
- What results have been calculated.
- What action the user can take next.

### 10.3 Consistency
Similar actions should behave consistently across the application. For example, saving, editing, duplicating, searching, and reviewing records should follow familiar patterns.

### 10.4 Professional Language
Use terminology suitable for textile printing and color formulation. Avoid generic labels when a more accurate industry term is available.

### 10.5 Error Prevention
The product should help the user identify missing or inconsistent information before saving or relying on a formulation. Messages should explain the issue in clear language and help the user correct it.

---

## 11. Scope and Priorities

### 11.1 Core Product Scope
The central product experience should focus on:

1. Color formulation.
2. Pantone and standard color references.
3. Printing-paste formulation, especially transparent water-based paste.
4. Fabric and substrate compensation.
5. Saved formula and recipe library.
6. Materials and colorants library.
7. Technical reference and data-sheet management.
8. History, variations, and reuse of previous work.
9. Arabic and English interface support.
10. A simple, organized user experience.

These capabilities form the essential identity of ColorLab. All approved product domains must be represented in the initial product architecture and data model. Implementation depth and prediction capability may be staged, but a domain must not be silently removed from product scope.

### 11.2 Future Expansion
ColorLab should be designed as a product that can grow beyond its initial personal-use stage.

Potential future directions include:
- Support for additional users.
- More formulation categories and printing processes.
- Broader material and supplier management.
- More advanced comparison and analysis of previous formulations.
- Additional reference standards and technical resources.
- More extensive production and workflow support.

Future expansion should not make the first version unnecessarily complex. The initial product should establish a strong, useful foundation that can be extended later.

---

## 12. What Is Outside the Scope of This Document

This PRD describes the product from the user's and business's point of view. It does not specify how the software should be programmed or technically constructed.

The software engineer or development team should use this document to understand:
- What ColorLab is intended to achieve.
- Who will use it.
- What the user needs to do.
- What information the system should manage.
- How the main functions relate to one another.
- What the expected user experience should be.

Technical decisions and implementation details should be proposed separately by the development team.

---

## 13. Product Acceptance Expectations

ColorLab should be considered functionally aligned with this PRD when the user can complete the following activities in a clear and reliable way:

0. See the approved four-second, calm and elegant ColorLab welcome experience with the exact greeting “Eng Abdelrahman Sayed”, followed automatically by the dashboard.
1. Switch between Arabic and English.
2. Navigate the application without facing an overcrowded interface.
3. Create and save a color formulation.
4. Use a Pantone code or another color reference as a formulation target.
5. Prepare and calculate a transparent water-based printing-paste recipe.
6. Record the materials and quantities used in a recipe.
7. Associate a formulation with a fabric or substrate.
8. Record and reuse substrate-specific adjustments.
9. Save, search, edit, duplicate, and review formulations and recipes.
10. Maintain a personal library of materials and colorants.
11. Upload, organize, find, and open technical data sheets and reference documents.
12. Access relevant documents from associated material or formulation records.
13. Review previous work and use it as the basis for a new formulation.
14. Preserve original records when creating new variations.

---

## 14. Guidance for the Software Engineer

Please treat this document as the product definition for ColorLab, not as a request to build a generic color calculator.

The most important point is that ColorLab must reflect the practical workflow of a textile printing professional. Color references, colorants, paste formulations, fabrics, substrates, technical data sheets, and previous production observations should work together as parts of one coherent product.

The application should be powerful in its capabilities but simple in its presentation. Each major task should have a clear workspace, and the user should be able to move naturally between related information.

The initial experience should be suitable for personal daily use while leaving a clear path for future growth.

**The expected outcome is a professional, organized, bilingual ColorLab application that helps the user formulate colors, prepare printing-paste recipes, account for fabric and substrate differences, and build a reusable technical knowledge library.**


---

# 15. Expanded Product Requirements — Approved Updates (26 December 2026)

> **Precedence:** This section expands and clarifies the original PRD. Where an earlier section describes a narrower scope (for example, a basic recipe calculator or a single paste category), this approved update takes precedence. These requirements define the intended product scope; they do not mean that every advanced capability must be implemented in the first release.

## 15.1 Product ambition: a textile color formulation system

ColorLab must evolve beyond a recipe record keeper into a professional textile color formulation, matching, prediction, and technical knowledge system.

The central workflow is:

1. Select or enter a target color.
2. Select the relevant colorant family, paste system, base composition, fabric/substrate, and process conditions.
3. Calculate a proposed formulation using available material data and validated model behavior.
4. Display ingredient percentages and weights for the chosen batch size.
5. Show a color preview and color-difference information only to the extent supported by reliable data.
6. Record laboratory/production trials and measured outcomes.
7. Use validated trial data to improve future predictions.

The application must never imply that a Pantone lookup or a digital screen preview alone can guarantee a physical textile match.

## 15.2 Pantone and other color-reference systems

### Supported Pantone families
The reference workflow must distinguish at least:
- Pantone Solid Coated (C).
- Pantone Fashion, Home + Interiors Cotton (TCX).
- Pantone Fashion, Home + Interiors Paper Green (TPG).

If a user enters a Pantone number without a suffix/system, show the available matching systems and ask the user to select the intended one. Display the exact reference code and system. Show the official name, swatch, and available colorimetric values only when the licensed or otherwise lawful source provides them.

Do not invent a mapping when a code is unavailable in a selected system. Explain that the systems represent different reference media and are not automatically interchangeable. A digital swatch is an on-screen approximation, not a physical textile guarantee.

### Pantone licensing is a critical dependency
The product must pursue an authorized digital route for Pantone data, preferably an official Pantone API or another license explicitly permitting the intended ColorLab use.

Before integration, obtain and document the applicable permission for:
- Accessing and searching the relevant libraries.
- Displaying color references and values in ColorLab.
- Storing or caching returned data, if permitted.
- Using returned values as inputs to formulation calculations.
- Updating/synchronizing the library.
- Personal/internal use, number of users, devices, and distribution model.
- C, TCX, and TPG coverage, including availability of Lab and spectral data.

A consumer Pantone Connect subscription or a Photoshop plug-in subscription must not be assumed to grant software-embedding, copying, storage, calculation, or redistribution rights for ColorLab. Do not embed unlicensed Pantone datasets or copy protected libraries. Do not use a file format or dataset under restrictive terms unless the license explicitly covers ColorLab's use.

### Lawful fallback if a Pantone license is unavailable or unsuitable
ColorLab must remain useful without an official Pantone integration:
- Allow the user to enter a Pantone/reference code and manually supplied values.
- Allow importing color data the user is legally entitled to use.
- Preserve source, owner/provider, version/date, provenance, and usage-rights notes for every imported reference.
- Clearly label manually entered, imported, licensed, measured, estimated, and validated data.
- Do not bundle or redistribute unlicensed Pantone data.
- Keep the reference-management layer separate from the formulation engine so an authorized source can be integrated later without redesigning the entire product.

## 15.3 Multi-source color intelligence and data provenance

The formulation engine must not rely on a single database, a single website, or TDS documents alone.

Use a curated set of legally accessible and relevant sources, including where available:
- Official pigment, dye, and chemical manufacturers.
- Manufacturer TDS and SDS documents.
- Standards bodies and recognized color-science references.
- CIE-related colorimetric information and applicable ISO standards.
- Colour Index classification information where lawfully accessible.
- Scientific and technical publications.
- Validated industry databases.
- Licensed Pantone data.
- The user's own measured laboratory and print-trial data.

Every imported or stored technical value should retain:
- Value and unit.
- Material/product and context to which it applies.
- Source name and source document/reference.
- Source URL or document identifier, when available.
- Version, publication date, or retrieval date, when known.
- Whether the value is official, measured, user-entered, estimated, calculated, or empirically validated.
- Reliability/applicability notes and usage-rights restrictions.

When sources conflict, show the conflict and its sources. Do not silently average or merge incompatible values. Apply a documented source-priority and applicability rule, while allowing the user to inspect and override values where appropriate.

Only use data in calculations when it is relevant to the specific pigment/dye, paste chemistry, substrate, and process. Availability online does not automatically make a value accurate, suitable, or legally reusable.

## 15.4 Pigments and dyes

ColorLab must support both **Pigments** and **Dyes** as distinct material and formulation classes.

The system must not assume that the same formulation model, compatibility rules, or process behavior applies to both. Store class-specific properties, chemistry, application requirements, compatibility constraints, and calibration/trial behavior. The product may stage advanced prediction capabilities, but both material families are in the approved product scope from the outset.

## 15.5 Two formulation modes

Provide two selectable formulation modes:

### A. Available Materials Mode
Calculate a proposed formula using only materials that the user has marked as currently available/approved in their own material inventory.

### B. Smart Material Recommendation Mode
When the available materials cannot reach the target adequately, or a better result may be possible, the system may recommend additional materials. It must:
- Explain why each new material is recommended.
- Identify which materials are already available and which are proposed additions.
- Show the resulting proposed formulation clearly.
- Compare it with the Available Materials Mode where useful.
- Show cost or complexity comparisons only when the required data exists.
- Explain limitations and uncertainty.

The system must not invent material properties or claim an improvement that is unsupported by data.

## 15.6 Printing paste and ink systems

Provide a selector for these 16 approved categories, preserving the Arabic labels exactly:

1. عجينة مائية فواتح
2. عجينة مائية غوامق
3. عجينة بلاستيك فواتح
4. عجينة بلاستيك غوامق
5. عجينة بلاستيزول فواتح
6. عجينة بلاستيزول غوامق
7. عجينة فوم مائي فواتح
8. عجينة فوم مائي غوامق
9. عجينة فوم بلاستيزول فواتح
10. عجينة فوم بلاستيزول غوامق
11. عجينة رابر فواتح
12. عجينة رابر غوامق
13. عجينة إزالة فواتح
14. عجينة إزالة غوامق
15. عجينة فويل
16. عجينة جليتر

Each category must be capable of having its own:
- Technical properties and formulation constraints.
- Compatible pigments/dyes and auxiliaries.
- Base, clear, white, or other required components.
- Opacity, transparency, coverage, and application behavior.
- Process and curing requirements.
- TDS/SDS and supplier documentation.
- Calibration data and validated prediction behavior.

Light and dark variants are distinct systems; do not assume they share identical formulation behavior. Allow user-defined categories or variants to be added later. Do not invent technical recipes or default ratios.

## 15.7 Separate Paste Base Formulation module

Provide a dedicated **Paste Base Formulation** module, separate from colorant formulation.

For every paste category, the user must be able to:
- Create a base recipe from a blank form.
- Add, edit, remove, or replace ingredients at any time.
- Enter percentages or quantities.
- Set a target batch size.
- Add notes and link TDS/SDS documents.
- Review calculated weights and percentages.
- Save versions, duplicates, variants, and effective dates.

Do not pre-populate invented ingredient ratios. A base recipe remains blank until the user supplies actual composition data.

The selected base recipe becomes an input to the color formulation workflow. Colorant formulation is calculated separately and combined with the selected base according to explicit, visible rules.

## 15.8 Batch calculation methods

Support both calculation methods, selectable for each formulation:

1. **Add colorants on top of base paste:** for example, 1,000 g base paste plus 50 g colorants produces 1,050 g final mixture.
2. **Define final batch total:** for example, a 1,000 g final mixture is distributed between base paste and colorants.

Always identify which method is active. Show ingredient weights and percentages with sufficient precision. Define what the percentage denominator represents. Do not silently normalize or change other ingredients when the user edits a value. If normalization is offered, explain the rule and request/record the user's choice.

## 15.9 Formula percentages, precision, and live editing

- Display the complete formula and its percentage basis clearly.
- Where the selected formulation definition requires it, the final recipe percentages must total exactly 100% (subject to the application's defined numeric precision and rounding policy).
- Recalculate dependent weights and totals when the user changes batch size or ingredient values.
- Keep entered values distinguishable from calculated values.
- Preserve meaningful small quantities; never display a non-zero, relevant dose as 0.00 g merely because of inadequate display precision.
- Provide appropriate decimal precision and unit-aware calculations.
- Warn about invalid, incompatible, or out-of-range inputs.
- Never silently change ingredient ratios.

## 15.10 Target and formulation color comparison

During formulation work:
- Keep the original target reference/swatches fixed and visible.
- Show a separate preview for the current proposed or edited formulation.
- Update the formulation preview when inputs change, where the model supports it.
- Display Delta E only when the target and comparison values are in a compatible, documented color space and the calculation method is identified.
- Identify the Delta E method/version and relevant viewing conditions when available.
- Do not present an uncalibrated RGB blend as a scientific prediction of printed textile color.
- Clearly label previews as estimated, simulated, measured, or validated.
- Preserve the target reference when edits create a new working formula or variant.

## 15.11 Fabric and substrate compensation

Store substrate details that may affect the final appearance, including:
- Fabric/substrate name and category.
- Measured CIELAB values and/or spectral reflectance when available.
- Visual estimates only when measurement is unavailable, clearly marked as estimates.
- Fiber composition and fabric construction.
- Finish/treatment.
- Supplier and lot/batch.
- Relevant preparation and processing details.

Support separate formulation and compensation histories for white, off-white, grey, black, dyed, and other colored substrates. Consider substrate color together with colorant recipe, paste system, opacity/transparency, coverage, print process, and drying/curing conditions. Support white underbase where relevant.

Show the expected appearance on the selected substrate only to the level supported by the model. Warn when a target may be difficult or impossible with the current materials and process. Distinguish measured/validated compensation from estimates. Preserve substrate-specific trials and adjustments for reuse.

## 15.12 Material and colorant library

Material records should support relevant fields such as:
- Trade/product name, manufacturer, supplier, and product code.
- Pigment or dye classification and chemistry, where known.
- Colour Index identifier, where available and lawful to store.
- Material family and shade description.
- Lab and/or spectral data, where available.
- Tinting strength/color strength.
- Density, solids content, and other relevant physical properties.
- Compatibility with paste systems.
- pH, viscosity, recommended dosage, application conditions, storage, and limitations where relevant.
- Associated TDS, SDS, supplier documents, and internal notes.

Do not require fields that the user does not know. Preserve the provenance and status of each value. TDS-extracted values must be reviewed and confirmed by the user before being treated as trusted formulation inputs.

## 15.13 Technical References and Document Library

The user must be able to upload and organize:
- TDS and SDS documents.
- Supplier documents.
- Pigment, dye, paste, base, chemical, and auxiliary specifications.
- Color standards and reference documents.
- Scientific/technical references.
- Internal notes and trial reports.

Support metadata, tags, supplier/material links, document date/version, and links to related formulations and trials. Documents must be accessible from the relevant material or formulation workspace. Where automated extraction is available, show extracted values for user review; do not silently treat OCR or AI extraction as verified facts.

## 15.14 Adobe Photoshop and external color workflow integration

Photoshop is an auxiliary color-preparation and data-exchange tool, not a replacement for ColorLab's formulation engine or Pantone licensing.

Where technically feasible and legally permitted, support:
- User-supplied color values in Lab, RGB, CMYK, and HEX.
- Import/export of supported Photoshop swatch formats, including ACO and ASE where feasible.
- Import of user-created palettes and color references.
- Sampling colors from user-uploaded images.
- Exporting suitable ColorLab color values or palettes for use in external design tools.

For every imported or sampled color, preserve its source and relevant color-profile metadata when available. Image-sampled values must be labelled as image-derived estimates affected by image quality, embedded profile, editing, lighting/capture conditions, and display conditions. They are not certified physical measurements or automatically verified Pantone values.

A Pantone Connect subscription or Photoshop plug-in does not automatically grant ColorLab permission to copy, import, store, calculate from, or redistribute Pantone libraries. Any workflow involving Pantone data must comply with the applicable license.

## 15.15 Calibration, print trials, and learning from results

The prediction engine must be designed around color science, material behavior, and empirical calibration—not AI-only guesses or simplistic RGB mixing.

The system must support a trial record containing, where available:
- Target code/system and target Lab/spectral data.
- Pigments/dyes, product identifiers, and quantities.
- Base/paste composition and quantities.
- Batch total and calculation method.
- Fabric/substrate identity, composition, color, supplier, and lot.
- Printing process and relevant settings (for example, mesh, coverage, application details).
- Drying/curing conditions.
- Measured printed Lab and/or spectral reflectance.
- Delta E and its calculation method.
- Visual observations, corrections, operator notes, date, and formula revision.

The model should use these records to compare predicted and actual results and improve future suggestions. A proposed formula is a starting point until validated. Do not show a confidence score unless the underlying data supports a meaningful, calibrated score.

### Spectrophotometer readiness
A spectrophotometer is not currently available, but the product must be designed to accept measurement data later. The initial release must not be blocked by the absence of the device.

Initially, allow user-entered reference data, lawful external data, TDS information, and manual trial observations. Clearly label estimates and avoid claiming instrument-grade accuracy. Later, support import of Lab/spectral measurements using the instrument's available export formats; the exact instrument model and file format remain to be selected.

### Pilot-first approach
Do not attempt to build and validate prediction behavior across all 16 paste systems at once. Begin with one or two selected paste systems, a limited set of pigments/dyes, and selected fabrics. Validate prediction accuracy on trial shades not used to fit the model before expanding. Report accuracy by material/paste/substrate combination and mark unsupported combinations as record-keeping only rather than implying prediction capability.

## 15.16 Data management, migration, backup, and reliability

The existing application's saved data must be protected during future redevelopment.

Requirements:
- Provide reliable backup and restore.
- Version data formats and record schemas.
- Provide safe migration tools and preserve original record identifiers and history where practical.
- Test migrations on copies before applying them to user data.
- Preserve uploaded files and their associations.
- Allow export of user-owned records in a documented, reusable format.
- Clearly identify legacy/manual recipes that have not been calibrated; never relabel them as validated prediction data.
- Avoid data loss during application upgrades.
- Provide meaningful validation and error messages.

## 15.17 Initial product use and future expansion

The initial application remains personal-use and single-primary-user. The data model and product structure should leave room for future multi-user operation, additional devices, and broader professional use, without introducing unnecessary complexity into the initial interface.

---

# 16. Updated User Workflows

## Workflow F: Create a target formulation using a Pantone reference
1. Search for or enter the Pantone code.
2. Select the correct system (C, TCX, or TPG).
3. Retrieve the reference from an authorized source, or enter/import lawful user-provided values.
4. Review source, license/provenance, and available Lab/spectral information.
5. Select the paste system, base recipe, formulation mode, and substrate.
6. Calculate a proposed formulation using the selected materials and supported data.
7. Review weights, percentages, warnings, and the estimated preview.
8. Save the formula and later record the actual print-trial result.

## Workflow G: Import a color from Photoshop
1. Prepare or select the color/palette in Photoshop.
2. Export or copy the supported color values/swatches.
3. Import them into ColorLab.
4. Review the imported values, profile, source, and data status.
5. Select one color as a target/reference for a formulation.
6. Save the reference with its provenance and proceed through the textile formulation workflow.

## Workflow H: Build a paste base recipe
1. Select one of the 16 paste systems.
2. Create a blank base recipe.
3. Add the actual ingredients and user-known quantities/percentages.
4. Set the batch size and review calculated totals.
5. Attach TDS/SDS documents and notes.
6. Save a version; create a new version for later changes rather than overwriting historical production knowledge.

## Workflow I: Record a print trial and improve a formulation
1. Open a proposed or existing formulation.
2. Record the substrate and print-process details.
3. Print the trial and enter observations or instrument measurements.
4. Compare the actual result with the target and the predicted result.
5. Save corrections as a new formula version.
6. Make the trial data available to the calibration workflow with its provenance and validation status.

---

# 17. Updated Acceptance Criteria

In addition to the original acceptance expectations, ColorLab should be considered aligned with the expanded scope when it can:

1. Distinguish Pantone C, TCX, and TPG references and handle unavailable codes without inventing values.
2. Use authorized Pantone digital data if a suitable license is obtained, while remaining functional through lawful manual/import alternatives if not.
3. Record provenance and usage rights for imported color data.
4. Import supported user-provided Photoshop color values/palettes and label image-sampled colors as estimates.
5. Maintain distinct Pigment and Dye material classes and their relevant properties.
6. Offer Available Materials Mode and Smart Material Recommendation Mode.
7. Maintain all 16 specified paste-system categories with independent technical data and rules.
8. Create and maintain blank, user-defined paste base recipes without invented default ratios.
9. Support both approved batch calculation methods.
10. Display percentages, weights, and small doses with appropriate precision and transparent calculation rules.
11. Keep target and current formulation previews separate and show Delta E only when the underlying data and method support it.
12. Associate formulations with substrate properties and substrate-specific trial history.
13. Upload, organize, review, and link TDS/SDS and other technical references.
14. Record print trials and measured results for future calibration.
15. Accept spectrophotometer data in a future-compatible way without requiring a device for the first release.
16. Preserve legacy records, provide backup/restore, and use versioned data migrations.
17. Clearly distinguish manual, imported, estimated, calculated, measured, and validated information.
18. Avoid presenting unvalidated predictions as guaranteed production matches.

---

# 18. Open Decisions to Resolve During Technical Discovery

The following are not to be guessed by the developer. They must be investigated and agreed before the relevant implementation stage:

1. Pantone API/license availability, permitted uses, supported libraries, storage/caching terms, and actual quote.
2. Initial pilot paste system(s), first pigment/dye set, and first fabric/substrate set.
3. Spectrophotometer make/model and available export formats when the device is acquired.
4. Required color-difference method (for example, CIEDE2000), illuminant, observer, and measurement geometry based on the real workflow and instrument.
5. Initial target accuracy/acceptance threshold, to be set only after reviewing measurement capability and pilot results.
6. Whether the initial application must operate fully offline or may use permitted online data sources.
7. Which Photoshop exchange formats are practical to support in the first implementation.
8. Which legacy data and uploaded files must be migrated, and the verified restore procedure.
9. The first end-to-end pilot workflow and the real materials/TDS data available to populate it.

These open decisions must be documented with options, trade-offs, dependencies, and a recommendation. Do not silently choose values that materially affect color accuracy, licensing, or preservation of the user's data.

---

# 19. Development Governance and Delivery Principles

- This PRD defines **what** ColorLab should do. A separate Technical Architecture document must define **how** it will be built.
- Before implementation, the developer must inspect the existing repository and map each requirement to existing functionality, required changes, or new modules.
- Preserve and extend reusable existing functionality where sound; do not rewrite the project without evidence.
- Protect the current project with a recoverable baseline and verified backup before migrations or structural changes.
- Implement in small, testable phases. Each phase must have explicit deliverables, tests, and exit criteria.
- Do not start implementation merely from this PRD if the user has only requested planning or review. Begin coding only after explicit authorization.
- Do not claim that a feature is complete because a screen exists; verify its behavior, data persistence, calculations, and failure handling.
- Do not claim color prediction accuracy until it has been evaluated against actual print trials and independent validation samples.
- Keep the interface simple while allowing advanced capabilities to live in dedicated workspaces.

**Product north star:** ColorLab should turn trusted color references, real material properties, paste chemistry, substrate information, and measured print experience into increasingly useful textile color formulation recommendations—while keeping every source, assumption, calculation, and limitation visible to the user.


---

# 18. Final Consolidated Requirements and Binding Clarifications

This section is part of the authoritative PRD. If an earlier paragraph in this document appears to conflict with this section, this section takes precedence. No approved requirement may be removed, narrowed, or reclassified as out of scope without the user's explicit approval.

## 18.1 Product identity and ambition

ColorLab is a textile-printing color formulation, recipe management, technical-reference, and progressive prediction system. It is not merely:
- A Pantone lookup tool.
- A color picker.
- A recipe notebook.
- A generic RGB color mixer.
- An AI chatbot that guesses pigment ratios.

Its central purpose is to help the user move from a target color and a defined textile-printing context toward a technically justified proposed formulation, then record actual print-trial outcomes and improve future formulations through measured and empirical evidence.

The product must clearly distinguish:
1. Recipe arithmetic and mass-balance calculations.
2. Color-reference lookup and color-space conversions.
3. Scientific or model-based formulation predictions.
4. Empirical calibration based on actual print trials.
5. Measured results from instruments.
6. User-entered observations and visual estimates.

These are different levels of evidence and must never be presented as interchangeable.

## 18.2 Approved product scope from the beginning

The initial product architecture and data model must represent all of the following domains:
- Pigments.
- Dyes.
- All 16 printing-paste/ink-system categories.
- Paste-base recipes and their versions.
- Colorant formulations.
- Both formulation modes: Available Materials and Smart Material Recommendation.
- Both batch-mass calculation methods.
- Fabric and substrate records and compensation.
- Pantone and other color-reference records, including lawful manual/import alternatives.
- Technical data sources, provenance, and usage rights.
- Technical document library.
- Formula, recipe, trial, and revision history.
- Photoshop/external color exchange.
- Future spectrophotometer measurement import and calibration.
- Backup, restore, migration, and export.

The architecture must be extensible. Staging implementation or advanced prediction is acceptable; omitting the domain from the underlying data model is not.

## 18.3 The 16 printing-paste and ink-system categories

The following Arabic labels are the approved category names and must be preserved exactly:

1. عجينة مائية فواتح
2. عجينة مائية غوامق
3. عجينة بلاستيك فواتح
4. عجينة بلاستيك غوامق
5. عجينة بلاستيزول فواتح
6. عجينة بلاستيزول غوامق
7. عجينة فوم مائي فواتح
8. عجينة فوم مائي غوامق
9. عجينة فوم بلاستيزول فواتح
10. عجينة فوم بلاستيزول غوامق
11. عجينة رابر فواتح
12. عجينة رابر غوامق
13. عجينة إزالة فواتح
14. عجينة إزالة غوامق
15. عجينة فويل
16. عجينة جليتر

Each category must be independently configurable for relevant:
- Base and paste composition.
- Compatible pigments, dyes, auxiliaries, and additives.
- Opacity, transparency, coverage, and color strength behavior.
- Application and printing process.
- Curing/drying requirements.
- Technical limits, warnings, and material compatibility.
- Technical documents and supplier references.
- Calibration records, model support, and validation status.

Light and dark variants must not be assumed to behave identically. User-defined categories and variants may be added later. ColorLab must not fabricate default formulations or ratios for any category.

## 18.4 Pigments and dyes are separate material families

Both Pigments and Dyes are mandatory product domains. They must be separate, explicit material classes, not a single generic colorant type with a label.

Their records and rules must be capable of representing different:
- Chemistry and classification.
- Physical and colorimetric properties.
- Solubility, dispersion, and application behavior.
- Compatibility with paste systems and auxiliaries.
- Substrate/fiber suitability.
- Process and fixation requirements.
- Stability and limitations.
- Calibration datasets and prediction models.

The system may implement advanced dye prediction after pigment prediction, or vice versa, but both classes must be represented from the beginning. A capability not yet validated must be clearly marked as not yet supported for prediction rather than being implied to work.

## 18.5 Two mandatory formulation modes

### Available Materials Mode
The formulation engine must use only materials the user has marked as available and approved in the user's material inventory.

### Smart Material Recommendation Mode
The engine may recommend new or additional materials if the current inventory cannot adequately reach the target, or if supported evidence indicates a potentially better formulation.

The system must:
- Explain why each additional material is recommended.
- Clearly separate available materials from proposed additions.
- Show the proposed formula and relevant differences.
- Compare with Available Materials Mode when useful.
- Avoid claiming a better match without supporting data.
- Show cost or complexity only when the necessary reliable data exists.
- Explain uncertainty, compatibility constraints, and unsupported assumptions.

Both modes are approved requirements. Neither is to be treated as a user decision still pending.

## 18.6 Both batch calculation methods are mandatory

Each formulation must allow the user to choose the applicable method:

**Method A — Add colorants on top of base paste:** colorant mass is added to the stated base-paste mass; the final mass is the sum.

**Method B — Defined final batch mass:** the final target mass is fixed and distributed between base paste and colorants/other ingredients.

The application must show which method is active, define the percentage denominator, calculate ingredient masses correctly, and preserve adequate precision. Neither method may be removed or forced as the only method.

## 18.7 Independent Paste Base Formulation

Paste Base Formulation is a distinct module, separate from colorant formulation.

For each of the 16 paste-system categories, the user can create a blank base recipe and:
- Add, edit, remove, or replace ingredients.
- Enter quantities or percentages.
- Set a batch size.
- Attach TDS/SDS and technical references.
- Add notes and process information.
- Review calculated totals and percentages.
- Save versions, variants, and effective dates.

No default ratios may be invented or preloaded as factual recipes. User-entered base compositions are the source of truth until supported by validated data.

The colorant formula and paste-base recipe must remain separately identifiable and must be combined only according to explicit, visible calculation rules.

## 18.8 Pantone and reference data policy

Pantone families in scope:
- Pantone Solid Coated (C).
- Pantone Fashion, Home + Interiors Cotton (TCX).
- Pantone Fashion, Home + Interiors Paper Green (TPG).

If the user enters a number without a system suffix, the interface must show available matching systems and request a system selection. The system must preserve the exact code and system. It must not invent a missing code or silently map between C, TCX, and TPG.

Official Pantone integration is a planned, optional authorized integration—not a technical or operational dependency that prevents ColorLab from working. The product should pursue the official Pantone API or another explicitly authorized route if the license is suitable.

Before using an official source, the applicable license must be checked for search, display, storage/cache, updates, calculation use, user/device limits, and internal or commercial distribution. A Pantone Connect subscription or Photoshop plugin subscription must not be assumed to grant embedding or redistribution rights.

If licensing is unavailable, unsuitable, or too costly, ColorLab must continue through lawful alternatives:
- Manual entry of reference codes and color values.
- Import of data the user is legally entitled to use.
- User-created references and measured values.
- Other lawfully accessible references.

For every imported or user-entered reference, preserve source, provider/owner, version/date, provenance, and usage-rights notes. Do not bundle or redistribute unlicensed Pantone datasets.

A Pantone reference is a target reference, not a guaranteed textile-printing recipe. A screen swatch is an approximation, not a physical print guarantee.

## 18.9 Multi-source technical and color data

The formulation engine must not rely on one website, one database, TDS documents alone, or AI-generated assumptions.

Potential source classes include:
- Official pigment, dye, chemical, and paste manufacturers.
- Manufacturer TDS and SDS.
- Standards bodies and recognized color-science references.
- CIE colorimetric references and applicable ISO standards.
- Colour Index information where lawfully accessible.
- Scientific and technical publications.
- Validated industry databases.
- Licensed Pantone sources.
- User-provided and measured laboratory/print-trial data.

Every technical value must retain, where available:
- Value and unit.
- Applicable material, product, paste system, substrate, and process.
- Source and document/reference identifier.
- URL, version, publication date, or retrieval date.
- Data status: official, measured, user-entered, imported, estimated, calculated, or empirically validated.
- Applicability, reliability, and usage-rights notes.

Conflicting values must be visible with their sources. The system must not silently average incompatible values or select one without a documented applicability/priority rule. Online availability does not establish technical accuracy or reuse rights.

## 18.10 Scientific formulation and prediction principles

The formulation engine must be based on relevant color science, material behavior, and empirical calibration for textile printing.

It must account for the selected combination of:
- Pigment or dye identity and properties.
- Paste/ink chemistry and system.
- Base-paste composition.
- Substrate/fiber type and substrate color.
- Opacity, transparency, coverage, and underbase where relevant.
- Printing/application process and relevant settings.
- Drying, curing, or fixation conditions.
- Available measured and trial data.

Candidate physical or empirical models, including reflectance-based approaches such as Kubelka–Munk where their assumptions are appropriate, may be evaluated by engineering. No single model must be assumed to apply universally to every pigment, dye, paste system, substrate, and process.

The engine must distinguish:
- Established and validated capability.
- Model-supported but not yet sufficiently validated capability.
- Experimental/estimated capability.
- Unsupported combinations where only record-keeping is available.

Do not use simplistic RGB averaging as a substitute for textile formulation science. Do not claim exact matching or production readiness without supporting evidence. Do not display a confidence score unless it is meaningful and calibrated against relevant validation data.

## 18.11 Fabric and substrate compensation

Substrate is a core formulation variable, not an optional note.

Support records for white, off-white, grey, black, dyed, and other colored fabrics/substrates. Store, where available:
- Substrate color and measured CIELAB and/or spectral reflectance.
- Visual estimate when measurement is unavailable, clearly labelled as an estimate.
- Fiber composition and fabric construction.
- Finish/treatment.
- Supplier, lot, and batch.
- Relevant preparation and process details.

The model must consider substrate color together with the selected colorants, paste system, opacity/transparency, coverage, print process, and drying/curing. Support white underbase where relevant.

Preserve substrate-specific trials and adjustments. Warn when the requested target may be difficult or impossible with the available materials and process. Do not present estimated compensation as validated.

## 18.12 Calibration and print-trial learning

ColorLab must support empirical trial records that can include:
- Target code/system and target Lab/spectral data.
- Pigment/dye identifiers and quantities.
- Paste/base composition and quantities.
- Batch total and calculation method.
- Substrate identity, composition, color, supplier, and lot.
- Printing process and settings, including relevant mesh/coverage/application information.
- Drying/curing/fixation conditions.
- Measured printed Lab and/or spectral reflectance.
- Delta E method and result.
- Visual observations, corrections, operator notes, date, and formula revision.

Trial data must remain traceable to the exact formula, material records, substrate, paste system, and process conditions. The model may use suitable trial data to improve future suggestions, with validation that avoids simply testing on the same data used for fitting.

A spectrophotometer is not currently available. The first usable product must not depend on having one. Design for future import of Lab/spectral measurements and instrument metadata. Initial use may rely on user-entered values, lawful reference data, TDS information, and manual trial observations, clearly labelled by evidence status.

The specific first calibration pilot (paste system, pigments/dyes, fabrics, shades, and accuracy target) is **not yet approved**. It must remain a proposal until the user's available materials and TDS documents have been reviewed and the user explicitly approves the pilot.

## 18.13 Photoshop and external color workflow

Photoshop integration is a supporting workflow, not a replacement for ColorLab's textile formulation engine or Pantone licensing.

Where technically feasible and lawful, support:
- Typed/imported Lab, RGB, CMYK, and HEX values.
- User-created palettes.
- ACO and ASE swatch import/export where feasible.
- Color sampling from user-provided images.
- Export of suitable ColorLab color references/palettes for external design tools.

Preserve embedded color-profile and source information where available. Image-sampled values must be labelled as image-derived estimates, affected by image editing, profile, image quality, capture/lighting, and display conditions. They are not certified physical measurements or verified Pantone values.

ACB, live Photoshop plugins, or deeper integrations are not mandatory unless later justified and approved. Any Pantone-related transfer must comply with the applicable Pantone license.

## 18.14 Precision, calculation integrity, and color comparison

The application must:
- Show percentages and weights with sufficient decimal precision.
- Never display a meaningful non-zero dose as 0.00 g solely due to display rounding.
- Make percentage denominator and batch calculation method explicit.
- Keep user-entered values distinct from calculated values.
- Recalculate dependent values consistently when batch size or ingredient values change.
- Never silently change or normalize other ingredients.
- Explain normalization and obtain user choice before applying it.
- Keep the target reference fixed and separately display the current formulation preview.
- Label color previews as estimated, simulated, measured, or validated.
- Show Delta E only when inputs are compatible and the method/color space is identified; identify the method (for example, CIEDE2000 where selected) and relevant viewing conditions where available.

## 18.15 Data storage, offline use, migration, and protection

The product should be usable for its core local workflows without requiring a continuous internet connection. Online services may be used for optional integrations, authorized reference lookup, updates, or other clearly identified online functions.

The existing application's data must be protected during redevelopment:
- Inventory and inspect existing data before migration.
- Back up before any migration or upgrade.
- Test migration on copies first.
- Preserve original record IDs, values, names, notes, dates, and relationships wherever possible.
- Preserve uploaded documents and their links.
- Mark legacy formulas as manual/uncalibrated unless evidence supports a stronger status.
- Do not infer missing Pantone systems, Lab values, substrate data, or validation status.
- Provide reliable backup, restore, and user-owned data export.
- Version data formats and migration steps.
- Validate integrity after restore or migration.
- Avoid silent destructive changes.

The specific database technology is an engineering decision. The developer must compare stable, maintained options suitable for a Windows desktop application and justify the choice for reliability, migrations, backup, packaging, and long-term maintenance. Do not select a release-candidate or unstable database feature as a foundation without a documented risk assessment and explicit approval.

## 18.16 Welcome screen — final approved wording and timing

The opening experience must:
- Last exactly four seconds, including transition to the dashboard.
- Show the ColorLab identity/wordmark.
- Display the exact phrase **“Welcome to ColorLab”**.
- Display the exact personal greeting **“Eng Abdelrahman Sayed”**.
- Use a refined, calm, elegant professional visual style with subtle CMYK-inspired accents.
- Transition automatically to the dashboard without user action.

The two exact text strings must be preserved. The animation must not become longer than four seconds or require a dismissal click.

## 18.17 Personal-first product with expansion readiness

The first release is for one primary user and personal/internal use. The product should avoid unnecessary multi-user complexity in the initial interface while preserving a path to future multi-user, multi-device, and broader professional use.

## 18.18 Development governance and change control

The developer must:
1. Treat this PRD as the primary product source of truth.
2. Review the existing source code before proposing replacement or migration.
3. Separate existing implemented behavior from planned requirements.
4. Produce a traceability matrix linking every requirement to its module, data entities, implementation phase, and acceptance test.
5. Identify technical risks, dependencies, and genuinely unresolved user decisions.
6. Label technical recommendations separately from user-approved requirements.
7. Never treat a staged implementation phase as permission to delete or omit a requirement.
8. Never change the product scope or approved wording without documenting the change and obtaining the user's approval.
9. Work in reviewable phases with tests, backups, and acceptance checks.
10. Make no source-code or project-file changes until the user explicitly authorizes implementation.

## 18.19 Decisions already approved — do not ask the user to choose again

The following are approved requirements:
- Personal-first application with future expansion readiness.
- Arabic and English interface.
- Clean modular interface and contextual Arabic help for English technical terms.
- Exact four-second welcome experience and approved wording.
- Pantone C, TCX, and TPG reference handling.
- Lawful Pantone fallback if official licensing is unavailable or unsuitable.
- Multi-source technical data with provenance and rights.
- Both Pigments and Dyes.
- All 16 paste-system categories represented from the beginning.
- Separate Paste Base Formulation module with blank user-controlled recipes.
- Available Materials Mode and Smart Material Recommendation Mode.
- Both batch calculation methods.
- Fabric and substrate compensation.
- Photoshop/external color workflow support.
- Future spectrophotometer import and empirical calibration.
- Formula/document/trial history, data integrity, backup, restore, migration, and export.
- No invented default recipes or unsupported claims of color accuracy.

Do not ask the user to re-approve these items as if they were undecided.

## 18.20 Items that remain genuinely open

These items require review, evidence, or a future user decision; they must not be silently assumed:
- Which exact materials and TDS documents are available for the initial working dataset.
- Which paste system(s), colorants, fabrics, and target shades should form the first calibration pilot.
- The accuracy target for the pilot, set only after repeatability and measurement conditions are understood.
- The future spectrophotometer make/model and its export formats.
- Whether and when a Pantone license is commercially and legally suitable, subject to Pantone's terms and quote.
- Whether deeper Photoshop integration beyond file/value exchange is worth its cost and maintenance.
- Any business/commercial distribution model beyond the initial personal-use application.

Engineering may recommend solutions for technical choices such as database, framework, packaging, and test strategy, but must explain trade-offs and risks. These technical recommendations do not alter approved product requirements.

---

# 19. Product-Level Phasing Principles

This section guides prioritization without removing any approved scope.

## 19.1 Foundation and protection
Understand the current project, establish tests, protect existing data, correct calculation precision issues, and define reliable backup/restore and migration procedures.

## 19.2 Core data and workflow foundation
Establish maintainable records and relationships for all 16 paste systems, Pigments, Dyes, paste bases, colorants, substrates, documents, formulas, references, trials, provenance, and revisions. Advanced prediction is not required to be complete in this phase, but the underlying product model must support the full approved scope.

## 19.3 Practical formulation and recipe workflows
Deliver the user-controlled paste-base module, both batch methods, both formulation modes, material library, formula library, and clear calculation behavior.

## 19.4 Reference and external workflow
Implement Pantone reference handling through licensed data if authorized, plus lawful manual/import alternatives. Add supported Photoshop value/palette exchange where feasible.

## 19.5 Measurement and calibration readiness
Support trial records, Lab/spectral fields, Delta E with a documented method, measurement metadata, and future spectrophotometer imports.

## 19.6 Validated prediction in stages
Introduce prediction only for material/paste/substrate/process combinations supported by sufficient data. Begin with a pilot only after reviewing the user's actual materials and obtaining approval. Expand through measured trials and validation.

The above phases are an implementation sequence, not a reduction in the approved final product scope. The developer must provide a requirement-to-phase matrix and explain dependencies.

---

# 20. Final Product Acceptance Checklist

ColorLab's final product scope is not considered satisfied unless the following are addressed:

1. The app opens with the exact approved four-second welcome experience.
2. Arabic and English are supported consistently, with concise contextual Arabic help.
3. Navigation is clean, modular, and not overloaded.
4. Color formulation is distinct from simple recipe arithmetic.
5. Pantone C, TCX, and TPG are handled as distinct systems, without invented mappings.
6. Official Pantone integration is used only with appropriate authorization; lawful manual/import alternatives remain available.
7. Technical values preserve source, version, status, applicability, and usage rights.
8. Pigments and Dyes are distinct supported material classes.
9. All 16 paste-system categories are represented and independently configurable.
10. Paste Base Formulation is a separate user-controlled module with no fabricated default ratios.
11. Available Materials Mode and Smart Material Recommendation Mode are both available.
12. Both approved batch calculation methods are available.
13. Ingredient weights, percentages, totals, and precision are reliable and transparent.
14. Target and proposed-formula previews are separate and evidence-labelled.
15. Delta E is calculated only with a documented compatible method and inputs.
16. Fabric/substrate color, composition, finish, lot, coverage, and process effects can be represented.
17. Material records support relevant pigment/dye, chemistry, colorimetric, physical, compatibility, and process data.
18. TDS/SDS documents can be uploaded, organized, linked, and reviewed; extracted facts require user confirmation.
19. Photoshop/external color values and supported swatch exchange are available within technical and legal limits.
20. Print trials and measured results can be recorded and traced to formula, materials, substrate, paste, and process.
21. The product is ready for future spectrophotometer data import without requiring the device for initial use.
22. Prediction capability is clearly limited to validated combinations; unsupported combinations are not presented as reliable predictions.
23. Formula variants, revisions, history, and original records are preserved.
24. Existing data can be safely migrated, backed up, restored, and exported.
25. No approved requirement has been silently removed, weakened, or reclassified as optional.
26. The product remains practical for one primary user while preserving future expansion readiness.

---

**End of ColorLab Master PRD — Version 3.0 (Final Consolidated Requirements).**
