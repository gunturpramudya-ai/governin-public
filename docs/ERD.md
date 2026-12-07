# Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    OrgUnit ||--o{ OrgUnit : "parent-child"
    OrgUnit ||--o{ User : "memiliki"
    OrgUnit ||--o{ Assessment : "dinilai pada"
    OrgUnit ||--o{ CapaAction : "bertanggung jawab"

    CobitObjective ||--|{ CobitPractice : "terdiri dari"
    CobitPractice ||--|{ CobitActivity : "memiliki aktivitas"

    AssessmentCampaign ||--|{ Assessment : "mencakup"
    CobitObjective ||--o{ Assessment : "diuji dalam"

    Assessment ||--|{ ActivityResponse : "menyimpan skor"
    CobitActivity ||--o{ ActivityResponse : "mengukur"
    Assessment ||--o{ CapaAction : "menghasilkan temuan"
```
