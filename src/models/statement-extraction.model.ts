import { serializable, primitive, list, object } from "serializr";

export class ExtractedField {
  @serializable
  value: string | null = null;

  @serializable(list(primitive()))
  regionIds: number[] = [];

  @serializable
  confidence: number | null = null;

  @serializable
  uncertain: boolean = false;
}

export class ExtractedStatementRegionsItem {
  @serializable
  page = 1 as const;

  @serializable
  text: string = "";

  @serializable
  confidence: number = 0;

  @serializable(list(primitive()))
  box: [number, number, number, number] = [0, 0, 0, 0];
}

export class ExtractedStatementTransactionsItem {
  @serializable
  row: number = 0;

  @serializable
  page = 1 as const;

  @serializable(object(ExtractedField))
  bookedOn: ExtractedField = new ExtractedField();

  @serializable(object(ExtractedField))
  description: ExtractedField = new ExtractedField();

  @serializable(object(ExtractedField))
  amountPaise: ExtractedField = new ExtractedField();
}

export class ExtractedStatement {
  @serializable
  engine: string = "";

  @serializable
  version: string = "";

  @serializable(list(object(ExtractedStatementRegionsItem)))
  regions: ExtractedStatementRegionsItem[] = [];

  @serializable(object(ExtractedField))
  borrowerId: ExtractedField = new ExtractedField();

  @serializable(object(ExtractedField))
  accountId: ExtractedField = new ExtractedField();

  @serializable(object(ExtractedField))
  period: ExtractedField = new ExtractedField();

  @serializable(object(ExtractedField))
  currency: ExtractedField = new ExtractedField();

  @serializable(object(ExtractedField))
  openingPaise: ExtractedField = new ExtractedField();

  @serializable(object(ExtractedField))
  closingPaise: ExtractedField = new ExtractedField();

  @serializable(list(object(ExtractedStatementTransactionsItem)))
  transactions: ExtractedStatementTransactionsItem[] = [];

  @serializable(list(primitive()))
  warnings: string[] = [];
}

export class StatementExtractionError {
  @serializable
  code: string = "";

  @serializable
  message: string = "";
}

export class StatementExtraction {
  @serializable
  id: string = "";

  @serializable
  caseId: string = "";

  @serializable
  documentId: string = "";

  @serializable
  status: "running" | "succeeded" | "failed" = "running";

  @serializable
  createdAt: string = "";

  @serializable
  completedAt: string | null = null;

  @serializable(object(ExtractedStatement))
  result: ExtractedStatement | null = null;

  @serializable(object(StatementExtractionError))
  error: StatementExtractionError | null = null;
}

export class StatementValuesTransactionsItem {
  @serializable
  bookedOn: string = "";

  @serializable
  amountPaise: string = "";

  @serializable
  description: string = "";

  @serializable
  page = 1 as const;

  @serializable
  row: number = 0;
}

export class StatementValues {
  @serializable
  borrowerId: string = "";

  @serializable
  accountId: string = "";

  @serializable
  period: string = "";

  @serializable
  currency = "INR" as const;

  @serializable
  openingPaise: string = "";

  @serializable
  closingPaise: string = "";

  @serializable(list(object(StatementValuesTransactionsItem)))
  transactions: StatementValuesTransactionsItem[] = [];
}

export class StatementVerification {
  @serializable
  id: string = "";

  @serializable
  caseId: string = "";

  @serializable
  documentId: string = "";

  @serializable
  extractionId: string = "";

  @serializable
  statementId: string = "";

  @serializable
  verifiedAt: string = "";

  @serializable(object(StatementValues))
  values: StatementValues = new StatementValues();
}
