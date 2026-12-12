import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/options";
import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";
import { User } from "next-auth";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const session = await getServerSession(authOptions);
  const user: User = session?.user as User;

  if (!session || !session.user) {
    console.warn("User not authenticated");
    return Response.json(
      {
        success: false,
        message: `Not Authenticated`,
      },
      {
        status: 401,
      }
    );
  }

  await dbConnect();

  const userId = new mongoose.Types.ObjectId(user._id);

  try {
    const userMessages = await UserModel.aggregate([
      { $match: { _id: userId } },
      { $unwind: '$messages' },
      { $sort: { 'messages.createdAt': -1 } },
      { $group: { _id: '$_id', messages: { $push: '$messages' } } },
    ]);

    const messages = userMessages?.[0]?.messages ?? [];

    return Response.json(
      {
        success: true,
        messages,
      },
      {
        status: 200,
      }
    );

  } catch (error) {
    console.error(`Error fetching messages: ${error}`);
    return Response.json(
      {
        success: false,
        message: `Error getting the messages of User`,
      },
      {
        status: 500,
      }
    );
  }
}
