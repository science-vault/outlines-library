# Outlines Library

A GitHub Pages catalogue of Western Australian course and assessment outlines, part of the Science Vault Resource Hub.

Add or update catalogue entries in `catalog.json`. Each entry records its title, subject, year, pathway, outline type, publisher and original source. Use publisher-hosted PDF and Word links when available. The site provides search, filters and grid and directory views.

The starting collection links to SCSA sample documents. Confirm teaching-year syllabus applicability through the linked source page.

Record `added` as an ISO timestamp and `teachingYear` only when the document or publisher explicitly identifies it. Add `teachingYearBasis: "from"` for material labelled “for teaching from” a particular year. Set `publisher` to SCSA or the school name. An optional `thumbnail` points to a real first-page image. Without one, the Preview button opens the publisher PDF in the native browser viewer.

The upload collection in `catalogue/` points directly to the original Word documents in `Resources/`. The directory groups outlines by publisher, subject and year level, then orders them by teaching year.

Uploaded documents retain their original filenames and use reader-friendly titles in the catalogue. Exact byte duplicates are indexed once. A school, year level or teaching year is shown when the source provides enough information to identify it.
