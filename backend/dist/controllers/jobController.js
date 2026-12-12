import Job from "../models/Jobs.js";
export const createJob = async (req, res) => {
    try {
        const { title, company, location, type, description, salary, skills, createdBy, } = req.body;
        if (!title || !company || !location || !type || !description || createdBy) {
            res.status(400).json({
                message: "Please provide all required fields"
            });
            return;
        }
        const job = await Job.create({
            title,
            company,
            location,
            type,
            description,
            salary,
            skills,
            createdBy,
        });
        res.status(201).json({
            message: "job created successfully",
            job,
        });
    }
    catch (error) {
        console.error("cretaed job error", error);
        res.status(500).json({
            message: "Server error while creating job ",
        });
    }
};
//# sourceMappingURL=jobController.js.map