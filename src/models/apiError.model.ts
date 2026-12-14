import { createModelSchema, optional, primitive } from "serializr";

export class ApiErrorModel {
  message = "";
  code?: string;
}

createModelSchema(ApiErrorModel, {
  message: primitive(),
  code: optional(primitive()),
});
