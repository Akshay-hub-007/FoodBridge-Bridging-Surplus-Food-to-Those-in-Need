import { Heart, Utensils, Users } from "lucide-react";

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Left section */}
      <div className="hidden lg:flex lg:w-1/2 bg-emerald-700 text-white p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white/15 p-3 rounded-xl">
            <Heart size={28} />
          </div>
          <span className="text-2xl font-bold">FoodBridge</span>
        </div>

        <div className="max-w-lg">
          <p className="text-emerald-200 font-semibold mb-4">
            SHARE FOOD. SPREAD HOPE.
          </p>

          <h1 className="text-5xl font-bold leading-tight">
            Every meal shared makes a difference.
          </h1>

          <p className="text-emerald-100 mt-6 text-lg">
            Connect surplus food with people who need it.
            Together, we can reduce food waste and fight hunger.
          </p>

          <div className="flex gap-8 mt-10">
            <div className="flex items-center gap-2">
              <Utensils />
              <span>Save Food</span>
            </div>

            <div className="flex items-center gap-2">
              <Users />
              <span>Help Communities</span>
            </div>
          </div>
        </div>

        <p className="text-emerald-200 text-sm">
          Making food donations simple and meaningful.
        </p>
      </div>

      {/* Right section */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-center gap-2 mb-8 text-emerald-700">
            <Heart size={28} />
            <span className="text-2xl font-bold">FoodBridge</span>
          </div>

          <h2 className="text-3xl font-bold text-slate-800">
            {title}
          </h2>

          <p className="text-slate-500 mt-2 mb-8">
            {subtitle}
          </p>

          {children}
        </div>
      </div>
    </div>
  );
}