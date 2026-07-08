# website summary(purpose, layout, architecture etc)

## purpose:
of the website: to show to the wide audience in a closed net(IDF) all of the products of the R&D lab in the unit(which is called “Yated”) using impressive professional and minimalistic design and content.

## general architecture:
The site was built using React(JSX+CSS) in order to make the website with components that will be used in multiple pages and also faster rendering for the users.

## main components:
- Background - a static image in the background
- Window Page: A “floating” white window that is used as the background on the content of the pages. all of the pages only has a Window Page component in the center(as for the floating white background component) except for the Products Page that also has the Tag Filter floating white window.
- Nav Bar: “floting” navbar on the top of the screen, constant in all pages. Has links for all pages(Yated - with the yated logo next to it, Mop Processes, Products, Contact).
- Main Button: used in the Yated Page, Mop Processes Page and Contact Page. colorful and has a hover animation.
- Secondary Button: smaller, white fill window used in the Tag Filter to clear the checkboxes.
- Scrollbar Light(AKA scrollbar) and Scrollbar Dark: same feature, same design except for the colors. I made 2 modes on the website, Light Mode: white background, Scrollbar Light and blue-cyan hues. Dark Mode: gray background, Scrollbar Dark and purple hues.
- Model Viewer: used in order to take the .glb files of the 3D models and implement them in the website. lock a certain axis, give acceleration etc.
- Mop Steps: used in the Mop Processes Page to dictate the logic of the steps and their general design.
- Mouse Click Animation: in the Yated Page, a cursor(mouse pointer) is shown. an svg file of a cursor that i gave style and animation.
- Products Card: a single product’s structure in the Products Page, it contains: main image, short description and tags for the Products Page screen. It also contains more possible images/3D models and longer description in case the user clicked and the Popup Window showed.
- Product Popup: opens when a product in the Products Page is clicked. it shows more info on the product and similar products at the bottom.

## general build:
the site has a few pages:
- Yated Page - the first page(landing page) has general info about the unit, video, 3D models and button - to Mop Processes Page.
- Mop Processes Page: It has info on the R&D lab and steps for potential clients(so they will know what process they will be expecting to get. has a button to the Products Page.
- Products Page: a page with all of the products, if the user clicks on one of the products, there is a Popup Window. The user also has a search bar at the top(he can search a part of the product's name and it will filter.
Each product has tags(charger, medical etc). the page also has a way to filter based on tags(i checked medical and i will only see medical)
- Contact Page: the last page, if users want to reach out, they can fill their info and after they click the button on the bottom, their outlook will open with the structured message and be ready to send.

## holdbacks:
The site is going to be on Sharepoint. That causes a few problems:
- all of the paths must be relative to the original SharePoint url and only then the path of the asset(video, 3D, images, fonts etc)
- cant upload an MP4,JSON and others. The way i went around it is uploading the video as a .file instead of .mp4 and the JSON as a .txt file. I convert it back in the actual code.
- I need to run build the project before I upload it to the closed net, afterwards I cant edit the code easily(it's composed and messy). To fix that, I created .txt files to store all of the text in the website as well as the relative paths to all of the assets and the starting path of the SharePoint.

## responsiveness:
the website will be shown on Desktops and TVs, that means that there is a variety of resolutions the site should be responsive to.
possible resolutions:
- the more common ones(16:9) - 1600X900, 1920X1080(full HD), 2560X1440(2K) 3840 x 2160(4K) and 7680X4320(8K).
- other less common ratios(should be responsive from low px amount to high in those ratios) - 5:4(ie 1280X1024), 4:3(ie 1280X960), 21:9(3440X1440). The actual resolution is just an example and the point is that the site needs to be responsive for all of those ratios and more.
There is also a zoom aspect: if I'm on 1920X1080 res but my zoom is 150%(either in the desktop settings or the browser) needs to be considered.
