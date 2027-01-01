# multiRPC
why have 1 rpc when you can have more?

<img width="539" height="399" alt="01" src="https://github.com/user-attachments/assets/9b466a88-4af0-46df-b9f1-ca53be8c5363" />




<details>
<summary><b>+</b></summary>
<br/>

<img width="539" height="399" alt="02" src="https://github.com/user-attachments/assets/d09e0bbb-f975-4cf4-b297-c3b79041124c" />

<br/><br/>
</details>

## installation

## desktop
### 1.

**clone the repo or do a manual copy**
```bat
cd path\to\Vencord\src\userplugins
git clone https://github.com/ur_user/multiRPC
```

#### manual
create a folder `Vencord/src/userplugins/multiRPC/`
, then copy `index.tsx` into that folder

### build vencord

```bat
cd path\to\Vencord
pnpm build
```

### enable plugin

go in discord, then settings, then click on plugins and search up 'multiRPC'

## browser
(not sure if it works on firefox, but ill test it out soon. as of now, youll have to deal with chrome lol.)

1. fork the repo, go to actions, enable workflows and click run workflow
2. once the build finishes loading, download the zip file on the bottom
3. extract the zip into a folder, open new tab and enter `chrome://extensions`. enable developer mode on the top right corner, and click load unpacked on the top left corner and insert the extracted folder
<details>
<summary><b>+</b></summary>
<br/>
<img width="930" height="534" alt="Screenshot 2026-12-31 12 18 37 PM" src="https://github.com/user-attachments/assets/a10966e4-38ac-4eb3-8efd-98c3c50bae5b" />
<br/><br/>
</details>


<p>same steps to enable the plugin.</p>

#### MAKE SURE YOU HAVE YOUR ORIGINAL VENCORD EXTENSION DISABLED!
this is so the extracted folder youre about to load doesnt cause any problems with the main vencord extension,youre basically cloning the extension but with extra stuff inside.


## EXTRA

2ND RPC CARD WILL TAKE AWHILE TO LOAD!!!!!!!
<p>you will need to use an application id for this. DO NOT USE THE SAME ONE OR IT WONT WORK!!!</p>
<p>same with the status, DONT USE THE SAME NUMBER OR THEY WILL OVERLAP!!!</p>
<p>0 = playing, 1 = streaming, 2 = listening, 3 = watching, 5 = competing</p>


<details>
<summary><b>features</b></summary>
<br/>
<img width="859" height="501" alt="Screenshot 2027-01-01 5 23 57 PM" src="https://github.com/user-attachments/assets/2fd6eced-dfc8-47bb-a712-a7be9aea095a" />

<img width="996" height="700" alt="Screenshot 2027-01-01 5 23 38 PM" src="https://github.com/user-attachments/assets/d89a6ea0-331d-476d-9e14-2fe4e2e95440" />
!!!! it might bug out a bit if you have a custom theme on !!!!!!!!
<br/><br/>
</details>
<p>if you simply want 1 custom rpc and 1 other rpc like for listening stuff on spotify, just fill in your first slot inside your json editor and leave the other one empty.</p>
<p>this might work the same with equicord but youd have to go through the same pain i went through to change the vencord thing to equicord</p>
