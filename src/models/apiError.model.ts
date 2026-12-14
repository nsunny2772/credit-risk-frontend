import { primitive, serializable } from "serializr";

export class ApiErrorModel {
  @serializable
  message = "";

  @serializable(primitive())
  code?: string;
}
