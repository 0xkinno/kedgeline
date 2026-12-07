# Keeper setup (GitHub Actions secret)

The keeper settles each ship day on the real-scale vessel so the chest keeps moving without anyone clicking. It needs one repository secret.

1. Open `env.local` in the repository folder (it is git-ignored and never committed) and copy the value of `KEEPER_PRIVATE_KEY`, including the leading `0x`.
2. In GitHub open the repository `0xkinno/kedgeline`, then **Settings**, **Secrets and variables**, **Actions**.
3. Click **New repository secret**. Name: `KEEPER_PRIVATE_KEY`. Value: the key you copied. Click **Add secret**.
4. Open the **Actions** tab, choose **keeper**, click **Run workflow** once to check it runs.
5. The workflow then runs every 10 minutes. The keeper address `0x4A07B72426fa8CE05F623EB49a9b5215E5759efa` pays only gas; keep a little OKB on it.

This is a test key for the hackathon. Do not reuse it for anything else.
