import React, { useEffect, useState } from "react";
import { Trophy, Medal, Award } from "lucide-react";
import { userApi } from "../lib/api";

interface LeaderboardUser {
  username: string;
  country: string;
  points: number;
  badges: {
    name: string;
    icon: string;
  }[];
}

interface LeaderboardResponse {
  users: LeaderboardUser[];
}

export const Leaderboard: React.FC = () => {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [country, setCountry] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await userApi.getLeaderboard(
          country || undefined,
          100
        ) as LeaderboardResponse;

        setUsers(response.users || []);
      } catch (err) {
        console.error("Leaderboard error:", err);
        setError("Unable to load leaderboard. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [country]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="text-center mb-8">
        <Trophy className="h-12 w-12 mx-auto mb-3 text-yellow-500" />
        <h1 className="text-3xl font-bold">
          Contributor Leaderboard
        </h1>
        <p className="text-gray-600 mt-2">
          Recognizing our top community contributors.
        </p>
      </div>

      <div className="mb-6 max-w-xs">
        <label className="block text-sm font-medium mb-2">
          Filter by country
        </label>

        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="w-full border rounded-md p-2 bg-white"
        >
          <option value="">All Countries</option>
          <option value="GH">Ghana</option>
          <option value="NG">Nigeria</option>
          <option value="KE">Kenya</option>
        </select>
      </div>

      {loading ? (
        <p className="text-center py-10 text-gray-500">
          Loading leaderboard...
        </p>
      ) : error ? (
        <p className="text-center text-red-600 py-10">
          {error}
        </p>
      ) : users.length === 0 ? (
        <p className="text-center py-10 text-gray-500">
          No contributors found.
        </p>
      ) : (
        <div className="overflow-x-auto border rounded-lg">
          <table className="w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-4">Rank</th>
                <th className="p-4">Contributor</th>
                <th className="p-4">Country</th>
                <th className="p-4">Points</th>
                <th className="p-4">Badges</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user, index) => (
                <tr
                  key={`${user.username}-${index}`}
                  className="border-t hover:bg-gray-50"
                >
                  <td className="p-4 font-semibold">
                    {index + 1}
                    {index === 0 && (
                      <Medal className="inline ml-2 h-5 w-5 text-yellow-500" />
                    )}
                  </td>

                  <td className="p-4 font-medium">
                    {user.username}
                  </td>

                  <td className="p-4">
                    {user.country || "Unknown"}
                  </td>

                  <td className="p-4 font-semibold">
                    {user.points}
                  </td>

                  <td className="p-4">
                    <div className="flex flex-wrap gap-2">
                      {user.badges?.length ? (
                        user.badges.map((badge, i) => (
                          <span
                            key={`${badge.name}-${i}`}
                            className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded"
                          >
                            {badge.icon || (
                              <Award className="inline h-3 w-3" />
                            )}{" "}
                            {badge.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-400">
                          None
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
