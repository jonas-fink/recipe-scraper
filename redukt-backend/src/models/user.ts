import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole = 'user' | 'admin';
export interface IUser extends Document {
    name?: string;
    email: string;
    password: string;
    role: UserRole;
    mcpTokenHash?: string;
    comparePassword(candidate: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
    {
        name: { type: String },
        email: { type: String, required: true, unique: true, lowercase: true },
        password: { type: String, required: true, select: false },
        role: {
            type: String,
            enum: ['user', 'admin'],
            default: 'user',
            index: true,
        },
        // sha256 des persönlichen MCP-Tokens (src/scripts/mcpToken.ts)
        mcpTokenHash: {
            type: String,
            select: false,
            index: { unique: true, sparse: true },
        },
    },
    { timestamps: true },
);

UserSchema.pre<IUser>('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 12);
});

UserSchema.methods.comparePassword = function (candidate: string) {
    return bcrypt.compare(candidate, this.password);
};

const stripPassword = {
    virtuals: true,
    // Passwort- und Token-Hash verlassen den Server nie.
    transform: (
        _doc: unknown,
        ret: { password?: string; mcpTokenHash?: string },
    ) => {
        const { password, mcpTokenHash, ...rest } = ret;
        return rest;
    },
};
UserSchema.set('toJSON', stripPassword);
UserSchema.set('toObject', stripPassword);

export default mongoose.model<IUser>('User', UserSchema);
