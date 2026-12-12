import { connectToDatabase } from "@/lib/database";
import { blockUser } from "@/modules/safety/block.service";
import { createNotification } from "@/modules/notification/notification.service";
import { filterForFeature } from "@/modules/safety/word-filter.service";
import UserModel from "@/modules/user/user.model";
import { AnonQuestionModel } from "./anon-question.model";

export type AskBoxState = {
  toUserId: string;
  enabled: boolean;
  requireLogin: boolean;
};

export async function getAskSettings(toUserId: string) {
  await connectToDatabase();
  const user = await UserModel.findById(toUserId)
    .select("allowAnonQuestions anonRequireLogin")
    .lean();
  if (!user) return null;
  return {
    enabled: user.allowAnonQuestions ?? true,
    requireLogin: user.anonRequireLogin ?? false,
  };
}

export async function getAskBoxStateForUsername(
  username: string
): Promise<AskBoxState | null> {
  await connectToDatabase();
  const user = await UserModel.findOne({ username: username.trim() })
    .select("_id allowAnonQuestions anonRequireLogin")
    .lean();
  if (!user) return null;
  return {
    toUserId: user._id.toString(),
    enabled: user.allowAnonQuestions ?? true,
    requireLogin: user.anonRequireLogin ?? false,
  };
}

export class AskQuestionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function askQuestion(input: {
  toUserId: string;
  fromUserId: string | null;
  text: string;
}) {
  const settings = await getAskSettings(input.toUserId);
  if (!settings) throw new AskQuestionError("This person is not available.", 404);
  if (!settings.enabled) {
    throw new AskQuestionError("Questions are turned off for this page.", 403);
  }
  if (settings.requireLogin && !input.fromUserId) {
    throw new AskQuestionError("Only signed-in people can ask here.", 401);
  }
  const filtered = filterForFeature("anonQuestion", input.text);
  if (filtered.blocked) {
    throw new AskQuestionError("That question contains words we cannot accept.", 400);
  }
  await connectToDatabase();
  const question = await AnonQuestionModel.create({
    toUserId: input.toUserId,
    fromUserId: input.fromUserId,
    text: filtered.text,
    status: "pending",
  });
  await createNotification(input.toUserId, "question", "/inbox");
  return { questionId: question._id.toString(), masked: filtered.matchedWords.length > 0 };
}

export type InboxQuestion = {
  id: string;
  text: string;
  answer?: string;
  answeredAt?: string;
  isPublic: boolean;
  status: string;
  createdAt: string;
  hasSender: boolean;
};

export async function getInboxFor(toUserId: string): Promise<InboxQuestion[]> {
  await connectToDatabase();
  const docs = await AnonQuestionModel.find({
    toUserId,
    status: { $ne: "deleted" },
  })
    .select("+fromUserId text answer answeredAt isPublic status createdAt")
    .sort({ createdAt: -1 })
    .lean();
  // fromUserId is used only to report hasSender; it never leaves this function.
  return docs.map((doc) => ({
    id: doc._id.toString(),
    text: doc.text,
    answer: doc.answer,
    answeredAt: doc.answeredAt?.toISOString(),
    isPublic: doc.isPublic,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    hasSender: Boolean(doc.fromUserId),
  }));
}

async function findOwnedQuestion(questionId: string, toUserId: string) {
  await connectToDatabase();
  const question = await AnonQuestionModel.findOne({ _id: questionId, toUserId })
    .select("+fromUserId")
    .exec();
  if (!question) throw new AskQuestionError("Question not found.", 404);
  return question;
}

export async function answerQuestion(
  questionId: string,
  toUserId: string,
  answerText: string,
  isPublic: boolean
) {
  const question = await findOwnedQuestion(questionId, toUserId);
  const filtered = filterForFeature("anonQuestion", answerText);
  if (filtered.blocked) {
    throw new AskQuestionError("That answer contains words we cannot accept.", 400);
  }
  question.answer = filtered.text;
  question.answeredAt = new Date();
  question.status = "answered";
  question.isPublic = isPublic;
  await question.save();
  if (question.fromUserId) {
    const sender = await UserModel.findById(question.fromUserId).select("username").lean();
    await createNotification(
      question.fromUserId.toString(),
      "answer",
      sender?.username ? `/u/${sender.username}` : "/inbox"
    );
  }
  return { masked: filtered.matchedWords.length > 0 };
}

export async function ignoreQuestion(questionId: string, toUserId: string) {
  const question = await findOwnedQuestion(questionId, toUserId);
  question.status = "ignored";
  question.isPublic = false;
  await question.save();
}

export async function deleteQuestion(questionId: string, toUserId: string) {
  const question = await findOwnedQuestion(questionId, toUserId);
  question.status = "deleted";
  question.isPublic = false;
  await question.save();
}

export async function setQuestionPublic(
  questionId: string,
  toUserId: string,
  isPublic: boolean
) {
  const question = await findOwnedQuestion(questionId, toUserId);
  if (question.status !== "answered") {
    throw new AskQuestionError("Only answered questions can be published.", 400);
  }
  question.isPublic = isPublic;
  await question.save();
}

/** Blocks the (never displayed) sender server-side, then removes the question. */
export async function blockSenderOfQuestion(questionId: string, toUserId: string) {
  const question = await findOwnedQuestion(questionId, toUserId);
  if (question.fromUserId) {
    await blockUser(toUserId, question.fromUserId.toString());
  }
  question.status = "deleted";
  question.isPublic = false;
  await question.save();
}

export async function getPublicAnswersFor(toUserId: string) {
  await connectToDatabase();
  const docs = await AnonQuestionModel.find({
    toUserId,
    status: "answered",
    isPublic: true,
  })
    .select("text answer answeredAt")
    .sort({ answeredAt: -1 })
    .limit(20)
    .lean();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    text: doc.text,
    answer: doc.answer ?? "",
    answeredAt: doc.answeredAt?.toISOString(),
  }));
}
